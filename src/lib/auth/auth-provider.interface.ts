/**
 * Sign-in, sessions and password management, behind one interface so the
 * account pages and API routes work the same on either backend:
 *   - MySqlAuthProvider:   users/sessions tables on the store's own MySQL
 *   - SupabaseAuthProvider: Supabase Auth
 * Chosen by DB_PROVIDER in auth.factory.ts.
 */

export type AuthResult = { ok: true } | { ok: false; error: string; status?: number };

export interface RequestMeta {
  userAgent?: string | null;
  ipAddress?: string | null;
  /** Site origin, for links in emails. */
  origin: string;
}

export interface AuthProvider {
  /** The signed-in user's id from the request cookies, or undefined. */
  getSessionUserId(): Promise<string | undefined>;

  signIn(email: string, password: string, meta: RequestMeta): Promise<AuthResult>;

  /** Create a customer account. `needsConfirmation` when an email must be confirmed first. */
  signUp(input: { name: string; email: string; password: string }, meta: RequestMeta): Promise<AuthResult & { needsConfirmation?: boolean }>;

  /** End this session, or every session of the user ("sign out everywhere"). */
  signOut(scope: "local" | "global"): Promise<void>;

  /** Email a reset link. Always resolves, so it can't reveal which emails have accounts. */
  requestPasswordReset(email: string, meta: RequestMeta): Promise<void>;

  /**
   * Set a new password from a reset link (token) or the recovery session.
   * Ends every session: the user signs in again with the new password.
   */
  resetPassword(token: string | null, newPassword: string, meta: RequestMeta): Promise<AuthResult>;

  /** Change the signed-in user's password; the current one is re-checked. */
  changePassword(currentPassword: string, newPassword: string): Promise<AuthResult>;

  /** Start an email change; takes effect once the new address confirms it. */
  requestEmailChange(newEmail: string, meta: RequestMeta): Promise<AuthResult>;
}
