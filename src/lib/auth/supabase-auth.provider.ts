import { createClient } from "@/lib/supabase/server";
import { AuthProvider, AuthResult, RequestMeta } from "./auth-provider.interface";
import { passwordPolicyError } from "./password";

/**
 * Supabase Auth, called server-side so tokens never pass through browser
 * JavaScript. Email links come back through /auth/callback, which exchanges
 * the one-time code for the session cookie.
 */
export class SupabaseAuthProvider implements AuthProvider {
  async getSessionUserId(): Promise<string | undefined> {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id;
  }

  async signIn(email: string, password: string): Promise<AuthResult> {
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (!error) return { ok: true };
    if (/confirm/i.test(error.message)) return { ok: false, error: "Please confirm your email address first.", status: 403 };
    if (/rate|too many/i.test(error.message)) return { ok: false, error: "Too many attempts. Please wait a few minutes.", status: 429 };
    return { ok: false, error: "That email and password combination does not match an account.", status: 401 };
  }

  async signUp(input: { name: string; email: string; password: string }, meta: RequestMeta) {
    const policy = passwordPolicyError(input.password);
    if (policy) return { ok: false as const, error: policy, status: 400 };
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email: input.email.trim(),
      password: input.password,
      options: {
        data: { name: input.name.trim() },
        emailRedirectTo: `${meta.origin}/auth/callback?next=/account`,
      },
    });
    if (error) {
      return /already registered/i.test(error.message)
        ? { ok: false as const, error: "An account with this email already exists. Try signing in.", status: 409 }
        : { ok: false as const, error: "We could not create your account. Please try again.", status: 400 };
    }
    // With email confirmation on, Supabase returns a user but no session.
    return { ok: true as const, needsConfirmation: !data.session };
  }

  async signOut(scope: "local" | "global"): Promise<void> {
    const supabase = await createClient();
    await supabase.auth.signOut({ scope });
  }

  async requestPasswordReset(email: string, meta: RequestMeta): Promise<void> {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${meta.origin}/auth/callback?next=/reset-password`,
    });
    // "User not found" is swallowed (no account enumeration); transport
    // failures are not an identity oracle, so they surface.
    if (error && !/user|not found|invalid/i.test(error.message)) throw error;
  }

  async resetPassword(_token: string | null, newPassword: string): Promise<AuthResult> {
    const policy = passwordPolicyError(newPassword);
    if (policy) return { ok: false, error: policy, status: 400 };
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return /same as the old|should be different/i.test(error.message)
        ? { ok: false, error: "That is your current password. Please choose a different one.", status: 400 }
        : { ok: false, error: "We could not update your password. Please request a fresh reset link.", status: 400 };
    }
    // End the recovery session so the link can't be replayed.
    await supabase.auth.signOut();
    return { ok: true };
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<AuthResult> {
    const policy = passwordPolicyError(newPassword);
    if (policy) return { ok: false, error: policy, status: 400 };
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    if (!data.user?.email) return { ok: false, error: "Please sign in again.", status: 401 };
    // Re-authenticate first: updateUser only needs a session, so without this
    // anyone at an unlocked device could lock the owner out.
    const { error: reauth } = await supabase.auth.signInWithPassword({ email: data.user.email, password: currentPassword });
    if (reauth) return { ok: false, error: "Your current password is incorrect.", status: 400 };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return /should be different|same as/i.test(error.message)
        ? { ok: false, error: "Your new password must be different from the current one.", status: 400 }
        : { ok: false, error: "We could not change your password. Please try again.", status: 400 };
    }
    return { ok: true };
  }

  async requestEmailChange(newEmail: string, meta: RequestMeta): Promise<AuthResult> {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser(
      { email: newEmail.trim() },
      { emailRedirectTo: `${meta.origin}/auth/callback?next=/account/security` }
    );
    if (!error) return { ok: true };
    return /already/i.test(error.message)
      ? { ok: false, error: "That email address is already in use.", status: 409 }
      : { ok: false, error: "We could not start the email change. Please try again.", status: 400 };
  }
}
