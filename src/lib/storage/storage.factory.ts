import { StorageProvider } from "./storage-provider.interface";
import { LocalStorageProvider } from "./local-storage.provider";
import { SupabaseStorageProvider } from "./supabase-storage.provider";

/**
 * STORAGE_PROVIDER=local|supabase. Unset, it follows DB_PROVIDER: a MySQL
 * store keeps files on its own disk, a Supabase store in Supabase Storage.
 */
export function storageProviderName(): "local" | "supabase" {
  const explicit = process.env.STORAGE_PROVIDER?.trim().toLowerCase();
  if (explicit === "local" || explicit === "supabase") return explicit;
  if (explicit) throw new Error(`Unknown STORAGE_PROVIDER "${explicit}". Use "local" or "supabase".`);
  return (process.env.DB_PROVIDER || "supabase").trim().toLowerCase() === "mysql" ? "local" : "supabase";
}

let provider: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  provider ??= storageProviderName() === "local" ? new LocalStorageProvider() : new SupabaseStorageProvider();
  return provider;
}
