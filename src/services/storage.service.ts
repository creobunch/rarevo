import { getStorageProvider } from "@/lib/storage/storage.factory";
import type { StoredAsset } from "@/lib/storage/storage-provider.interface";

/**
 * Storage service: validates and names uploads, then hands them to the
 * configured StorageProvider (local disk or Supabase Storage; see
 * storage.factory). Returns a URL that can be stored on a product, category
 * or homepage section.
 */

export type { StoredAsset };

export interface UploadResult {
  url: string;
  key: string;
  size: number;
  mimeType: string;
}

/** Image types the admin media pipeline accepts. */
export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

/** Hard ceiling for a single upload (8 MB). */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

export class StorageService {
  /**
   * Build a collision-proof, URL-safe object key from a user-supplied filename.
   */
  static buildObjectKey(fileName: string): string {
    const safeBase = fileName
      .replace(/\.[^.]+$/, "")
      .replace(/[^a-zA-Z0-9-]+/g, "-")
      .replace(/(^-|-$)+/g, "")
      .slice(0, 60)
      .toLowerCase() || "asset";

    const extMatch = fileName.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "bin";
    const unique = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    return `${safeBase}-${unique}.${ext}`;
  }

  /** Upload an asset and return its public URL. */
  static async uploadFile(
    fileName: string,
    fileBuffer: Buffer | ArrayBuffer | Uint8Array,
    mimeType: string
  ): Promise<UploadResult> {
    const key = StorageService.buildObjectKey(fileName);
    const body = fileBuffer instanceof Buffer ? fileBuffer : Buffer.from(fileBuffer as ArrayBuffer);
    const url = await getStorageProvider().put(key, body, mimeType);
    return { url, key, size: body.byteLength, mimeType };
  }

  /** Everything currently stored, newest first. */
  static async listFiles(limit = 200): Promise<StoredAsset[]> {
    return getStorageProvider().list(limit);
  }

  /** Permanently remove an asset. */
  static async deleteFile(key: string): Promise<boolean> {
    return getStorageProvider().delete(key);
  }
}
