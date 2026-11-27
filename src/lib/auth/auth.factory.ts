import { AuthProvider } from "./auth-provider.interface";
import { MySqlAuthProvider } from "./mysql-auth.provider";
import { SupabaseAuthProvider } from "./supabase-auth.provider";

/**
 * Accounts live wherever the data lives: DB_PROVIDER=mysql keeps them in the
 * store's own MySQL users/sessions tables, otherwise Supabase Auth.
 */
export function usesMySqlAuth(): boolean {
  return (process.env.DB_PROVIDER || "supabase").trim().toLowerCase() === "mysql";
}

let provider: AuthProvider | null = null;

export function getAuthProvider(): AuthProvider {
  provider ??= usesMySqlAuth() ? new MySqlAuthProvider() : new SupabaseAuthProvider();
  return provider;
}
