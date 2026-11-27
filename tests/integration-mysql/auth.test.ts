/**
 * MySQL auth provider against a real MySQL / MariaDB database.
 *
 * Runs only when MYSQL_TEST_URL is set (see repositories.test.ts). The cookie
 * jar and outgoing email are faked; everything else hits the database.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name)! } : undefined),
    set: (name: string, value: string) => void jar.set(name, value),
    delete: (name: string) => void jar.delete(name),
  }),
}));

const sent: { to: string; html: string }[] = [];
vi.mock("@/lib/email/email.factory", () => ({
  EmailFactory: { getProvider: () => ({ sendEmail: async (mail: { to: string; html: string }) => void sent.push(mail) }) },
}));

const url = process.env.MYSQL_TEST_URL;

describe.skipIf(!url)("MySQL auth provider", () => {
  let auth: import("../../src/lib/auth/mysql-auth.provider").MySqlAuthProvider;
  let mod: typeof import("../../src/lib/auth/mysql-auth.provider");
  let db: typeof import("../../src/lib/db/mysql");
  const run = Date.now().toString(36);
  const email = `auth-${run}@example.test`;
  const meta = { origin: "http://localhost:3000", userAgent: "vitest", ipAddress: "127.0.0.1" };
  const linkToken = (html: string) => decodeURIComponent(/token=([^"&]+)/.exec(html)![1]);

  beforeAll(async () => {
    process.env.DB_PROVIDER = "mysql";
    process.env.DATABASE_URL = url;
    db = await import("../../src/lib/db/mysql");
    mod = await import("../../src/lib/auth/mysql-auth.provider");
    auth = new mod.MySqlAuthProvider();
  });

  beforeEach(() => {
    sent.length = 0;
  });

  afterAll(async () => {
    await db.execute("DELETE FROM users WHERE email LIKE ?", [`%${run}%`]);
    await (await db.getPool()).end();
  });

  const sessionCount = async (userId: string) =>
    (await db.queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM sessions WHERE user_id = ?", [userId]))!.n;

  it("signs up, stores only a hash, and starts a session", async () => {
    expect((await auth.signUp({ name: "Test", email, password: "correct horse" }, meta)).ok).toBe(true);
    const token = jar.get(mod.SESSION_COOKIE)!;
    const userId = await auth.getSessionUserId();
    expect(userId).toBeTruthy();
    const row = await db.queryOne<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = ?", [userId]);
    expect(row!.password_hash).not.toContain("correct horse");
    expect(await db.queryOne("SELECT 1 FROM sessions WHERE token_hash = ?", [token])).toBeNull();
  });

  it("rejects duplicates, short passwords and wrong passwords", async () => {
    expect(await auth.signUp({ name: "Dup", email: email.toUpperCase(), password: "correct horse" }, meta))
      .toMatchObject({ ok: false, status: 409 });
    expect(await auth.signUp({ name: "Short", email: `short-${run}@example.test`, password: "short" }, meta))
      .toMatchObject({ ok: false, status: 400 });
    expect(await auth.signIn(email, "wrong password", meta)).toMatchObject({ ok: false, status: 401 });
    expect(await auth.signIn(`nobody-${run}@example.test`, "whatever1", meta)).toMatchObject({ ok: false, status: 401 });
  });

  it("changes password, keeping this session and ending others", async () => {
    await auth.signIn(email, "correct horse", meta); // a second session
    const userId = (await auth.getSessionUserId())!;
    expect(await sessionCount(userId)).toBe(2);
    expect(await auth.changePassword("wrong", "new password 1")).toMatchObject({ ok: false });
    expect((await auth.changePassword("correct horse", "new password 1")).ok).toBe(true);
    expect(await sessionCount(userId)).toBe(1);
    expect(await auth.getSessionUserId()).toBe(userId);
  });

  it("resets a password once, ending every session", async () => {
    const userId = (await auth.getSessionUserId())!;
    await auth.requestPasswordReset(email, meta);
    expect(sent).toHaveLength(1);
    const token = linkToken(sent[0].html);

    expect((await auth.resetPassword(token, "reset password 2", meta)).ok).toBe(true);
    expect(await sessionCount(userId)).toBe(0);
    expect(await auth.resetPassword(token, "another pass 3", meta)).toMatchObject({ ok: false });
    expect((await auth.signIn(email, "new password 1", meta)).ok).toBe(false);
    expect((await auth.signIn(email, "reset password 2", meta)).ok).toBe(true);
  });

  it("sends no reset email for an unknown address", async () => {
    await auth.requestPasswordReset(`nobody-${run}@example.test`, meta);
    expect(sent).toHaveLength(0);
  });

  it("changes email only after the new address confirms", async () => {
    const userId = (await auth.getSessionUserId())!;
    const next = `auth-new-${run}@example.test`;
    expect((await auth.requestEmailChange(next, meta)).ok).toBe(true);
    expect(sent.map((m) => m.to)).toEqual([next, email]);
    const token = linkToken(sent[0].html);

    const before = await db.queryOne<{ email: string }>("SELECT email FROM users WHERE id = ?", [userId]);
    expect(before!.email).toBe(email);
    expect((await mod.confirmEmailChange(token)).ok).toBe(true);
    expect((await mod.confirmEmailChange(token)).ok).toBe(false);
    const after = await db.queryOne<{ email: string }>("SELECT email FROM users WHERE id = ?", [userId]);
    expect(after!.email).toBe(next);
  });

  it("signs out everywhere", async () => {
    const userId = (await auth.getSessionUserId())!;
    await auth.signOut("global");
    expect(jar.has(mod.SESSION_COOKIE)).toBe(false);
    expect(await sessionCount(userId)).toBe(0);
    expect(await mod.userIdForSessionToken("not-a-real-token")).toBeUndefined();
  });
});
