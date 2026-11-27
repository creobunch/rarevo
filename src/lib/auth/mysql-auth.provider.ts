import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { AuthProvider, AuthResult, RequestMeta } from "./auth-provider.interface";
import { dummyPasswordHash, hashPassword, passwordPolicyError, verifyPassword } from "./password";
import { execute, isDuplicateKeyError, newId, queryOne, toDbDate, transaction } from "@/lib/db/mysql";
import { EmailFactory } from "@/lib/email/email.factory";
import { getStoreDisplayName } from "@/lib/config/store.config";
import { escapeHtml } from "@/lib/email/html";

/**
 * Accounts on the store's own MySQL database.
 *
 * Sessions: a 256-bit random token in an httpOnly cookie. Only its SHA-256 is
 * stored, so a leaked backup can't be replayed as a login. Sessions last 30
 * days and are revocable (sign out, sign out everywhere, password reset).
 */
export const SESSION_COOKIE = "session_token";
const SESSION_DAYS = 30;
const RESET_MINUTES = 60;

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const normaliseEmail = (email: string) => email.trim().toLowerCase();

/** Look up the user a raw session token belongs to (used by middleware too). */
export async function userIdForSessionToken(token: string | undefined): Promise<string | undefined> {
  if (!token) return undefined;
  const row = await queryOne<{ user_id: string }>(
    "SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP(3)",
    [sha256(token)]
  );
  return row?.user_id;
}

async function startSession(userId: string, meta: RequestMeta): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await execute(
    "INSERT INTO sessions (token_hash, user_id, expires_at, user_agent, ip_address) VALUES (?, ?, ?, ?, ?)",
    [sha256(token), userId, toDbDate(expires), meta.userAgent?.slice(0, 255) ?? null, meta.ipAddress?.slice(0, 64) ?? null]
  );
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

async function currentToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export class MySqlAuthProvider implements AuthProvider {
  async getSessionUserId(): Promise<string | undefined> {
    return userIdForSessionToken(await currentToken());
  }

  async signIn(email: string, password: string, meta: RequestMeta): Promise<AuthResult> {
    const user = await queryOne<{ id: string; password_hash: string | null }>(
      "SELECT id, password_hash FROM users WHERE email = ?", [normaliseEmail(email)]
    );
    // Same work whether or not the account exists (see dummyPasswordHash).
    const valid = await verifyPassword(password, user?.password_hash ?? (await dummyPasswordHash()));
    if (!user || !valid) return { ok: false, error: "That email and password combination does not match an account.", status: 401 };
    await startSession(user.id, meta);
    return { ok: true };
  }

  async signUp(input: { name: string; email: string; password: string }, meta: RequestMeta) {
    const policy = passwordPolicyError(input.password);
    if (policy) return { ok: false as const, error: policy, status: 400 };
    const id = newId();
    try {
      await execute(
        "INSERT INTO users (id, email, name, role, password_hash, password_updated_at) VALUES (?, ?, ?, 'customer', ?, UTC_TIMESTAMP(3))",
        [id, normaliseEmail(input.email), input.name.trim(), await hashPassword(input.password)]
      );
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        return { ok: false as const, error: "An account with this email already exists. Try signing in.", status: 409 };
      }
      throw error;
    }
    await startSession(id, meta);
    return { ok: true as const, needsConfirmation: false };
  }

  async signOut(scope: "local" | "global"): Promise<void> {
    const token = await currentToken();
    if (token) {
      if (scope === "global") {
        const userId = await userIdForSessionToken(token);
        if (userId) await execute("DELETE FROM sessions WHERE user_id = ?", [userId]);
      } else {
        await execute("DELETE FROM sessions WHERE token_hash = ?", [sha256(token)]);
      }
    }
    (await cookies()).delete(SESSION_COOKIE);
  }

  async requestPasswordReset(email: string, meta: RequestMeta): Promise<void> {
    const user = await queryOne<{ id: string; name: string }>(
      "SELECT id, name FROM users WHERE email = ?", [normaliseEmail(email)]
    );
    if (!user) return; // same response as success: no account enumeration

    const token = randomBytes(32).toString("base64url");
    await execute(
      "INSERT INTO password_reset_tokens (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
      [sha256(token), user.id, toDbDate(new Date(Date.now() + RESET_MINUTES * 60_000))]
    );
    const link = `${meta.origin}/reset-password?token=${encodeURIComponent(token)}`;
    const store = getStoreDisplayName();
    await EmailFactory.getProvider().sendEmail({
      to: normaliseEmail(email),
      subject: `Reset your ${store} password`,
      html: `<p>Hello ${escapeHtml(user.name)},</p>
<p>Someone asked to reset the password for your ${escapeHtml(store)} account. If that was you, choose a new password here:</p>
<p><a href="${link}">Reset my password</a></p>
<p>This link works once and expires in ${RESET_MINUTES} minutes. If you didn't ask for this, you can ignore this email.</p>`,
    });
  }

  async resetPassword(token: string | null, newPassword: string, _meta: RequestMeta): Promise<AuthResult> {
    const policy = passwordPolicyError(newPassword);
    if (policy) return { ok: false, error: policy, status: 400 };
    if (!token) return { ok: false, error: "That reset link is not valid. Please request a new one.", status: 400 };

    const hash = await hashPassword(newPassword);
    const userId = await transaction(async (conn) => {
      const row = await queryOne<{ user_id: string }>(
        `SELECT user_id FROM password_reset_tokens
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3) FOR UPDATE`,
        [sha256(token)],
        conn
      );
      if (!row) return null;
      await execute("UPDATE password_reset_tokens SET used_at = UTC_TIMESTAMP(3) WHERE token_hash = ?", [sha256(token)], conn);
      await execute("UPDATE users SET password_hash = ?, password_updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [hash, row.user_id], conn);
      // A reset means the old password may be known to someone else:
      // end every existing session.
      await execute("DELETE FROM sessions WHERE user_id = ?", [row.user_id], conn);
      return row.user_id;
    });
    if (!userId) return { ok: false, error: "That reset link has expired or was already used. Please request a new one.", status: 400 };
    return { ok: true };
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<AuthResult> {
    const token = await currentToken();
    const userId = await userIdForSessionToken(token);
    if (!userId || !token) return { ok: false, error: "Please sign in again.", status: 401 };
    const policy = passwordPolicyError(newPassword);
    if (policy) return { ok: false, error: policy, status: 400 };

    const user = await queryOne<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE id = ?", [userId]);
    if (!(await verifyPassword(currentPassword, user?.password_hash))) {
      return { ok: false, error: "Your current password is incorrect.", status: 400 };
    }
    await transaction(async (conn) => {
      await execute(
        "UPDATE users SET password_hash = ?, password_updated_at = UTC_TIMESTAMP(3) WHERE id = ?",
        [await hashPassword(newPassword), userId],
        conn
      );
      // Keep this device signed in; sign every other session out.
      await execute("DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?", [userId, sha256(token)], conn);
    });
    return { ok: true };
  }

  async requestEmailChange(newEmail: string, meta: RequestMeta): Promise<AuthResult> {
    const userId = await this.getSessionUserId();
    if (!userId) return { ok: false, error: "Please sign in again.", status: 401 };
    const email = normaliseEmail(newEmail);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Enter a valid email address.", status: 400 };
    const taken = await queryOne("SELECT id FROM users WHERE email = ?", [email]);
    if (taken) return { ok: false, error: "That email address is already in use.", status: 409 };
    const user = await queryOne<{ email: string }>("SELECT email FROM users WHERE id = ?", [userId]);

    const token = randomBytes(32).toString("base64url");
    await execute(
      "INSERT INTO email_change_tokens (token_hash, user_id, new_email, expires_at) VALUES (?, ?, ?, ?)",
      [sha256(token), userId, email, toDbDate(new Date(Date.now() + RESET_MINUTES * 60_000))]
    );
    const store = getStoreDisplayName();
    const link = `${meta.origin}/api/auth/confirm-email?token=${encodeURIComponent(token)}`;
    const mail = EmailFactory.getProvider();
    await mail.sendEmail({
      to: email,
      subject: `Confirm your new ${store} email address`,
      html: `<p>Confirm this address for your ${escapeHtml(store)} account:</p><p><a href="${link}">Confirm my new email</a></p>
<p>The link works once and expires in ${RESET_MINUTES} minutes.</p>`,
    });
    // Tell the current address too, so the owner notices a change they didn't make.
    if (user?.email) {
      await mail.sendEmail({
        to: user.email,
        subject: `Your ${store} email address is being changed`,
        html: `<p>Someone asked to change your ${escapeHtml(store)} account email to ${escapeHtml(email)}. If that wasn't you, change your password now.</p>`,
      });
    }
    return { ok: true };
  }
}

/**
 * Apply a confirmed email change. Exported for the confirmation route, which
 * is reached from the email link and may run without a session.
 */
export async function confirmEmailChange(token: string): Promise<AuthResult> {
  try {
    const changed = await transaction(async (conn) => {
      const row = await queryOne<{ user_id: string; new_email: string }>(
        `SELECT user_id, new_email FROM email_change_tokens
         WHERE token_hash = ? AND used_at IS NULL AND expires_at > UTC_TIMESTAMP(3) FOR UPDATE`,
        [sha256(token)],
        conn
      );
      if (!row) return false;
      await execute("UPDATE email_change_tokens SET used_at = UTC_TIMESTAMP(3) WHERE token_hash = ?", [sha256(token)], conn);
      await execute("UPDATE users SET email = ? WHERE id = ?", [row.new_email, row.user_id], conn);
      return true;
    });
    return changed ? { ok: true } : { ok: false, error: "That link has expired or was already used.", status: 400 };
  } catch (error) {
    if (isDuplicateKeyError(error)) return { ok: false, error: "That email address is already in use.", status: 409 };
    throw error;
  }
}
