import { mkdir, readdir, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { StorageProvider, StoredAsset } from "./storage-provider.interface";

/**
 * Files on the server's own disk, served by the /media/[key] route.
 *
 * STORAGE_DIR must sit outside the deployed app: hosts such as Hostinger
 * replace the app directory on every deploy, which would delete every upload.
 * Production refuses to start uploads without it rather than guessing.
 */
export const MEDIA_ROUTE = "/media";

/** Flat, URL-safe names only: no slashes, so no way out of STORAGE_DIR. */
const SAFE_KEY = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,199}$/;

export function isSafeKey(key: string): boolean {
  return SAFE_KEY.test(key) && !key.includes("..");
}

export function storageDir(): string {
  const dir = process.env.STORAGE_DIR?.trim();
  if (dir) return path.resolve(dir);
  if (process.env.NODE_ENV === "production") {
    throw new Error("Storage is not configured: set STORAGE_DIR to a folder outside the app directory.");
  }
  return path.resolve(".storage");
}

export function filePathFor(key: string): string {
  if (!isSafeKey(key)) throw new Error("Invalid asset key.");
  return path.join(storageDir(), key);
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
};

export function mimeTypeFor(key: string): string {
  return MIME_BY_EXT[key.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
}

export class LocalStorageProvider implements StorageProvider {
  async put(key: string, body: Buffer): Promise<string> {
    const file = filePathFor(key);
    await mkdir(path.dirname(file), { recursive: true });
    // "wx": never overwrite; keys are unique, so a clash is a bug.
    await writeFile(file, body, { flag: "wx" });
    return `${MEDIA_ROUTE}/${key}`;
  }

  async list(limit: number): Promise<StoredAsset[]> {
    const dir = storageDir();
    let names: string[];
    try {
      names = await readdir(dir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
      throw error;
    }
    const assets = await Promise.all(
      names.filter(isSafeKey).map(async (key): Promise<StoredAsset | null> => {
        const info = await stat(path.join(dir, key));
        return info.isFile()
          ? {
              key,
              url: `${MEDIA_ROUTE}/${key}`,
              size: info.size,
              mimeType: mimeTypeFor(key),
              updatedAt: info.mtime.toISOString(),
            }
          : null;
      })
    );
    return assets
      .filter((a): a is StoredAsset => a !== null)
      .sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))
      .slice(0, limit);
  }

  async delete(key: string): Promise<boolean> {
    try {
      await unlink(filePathFor(key));
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw error;
    }
  }
}
