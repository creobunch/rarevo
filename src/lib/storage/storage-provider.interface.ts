/** Where uploaded assets (product photos, banners) are kept. */
export interface StoredAsset {
  key: string;
  url: string;
  size: number;
  mimeType: string;
  updatedAt: string | null;
}

export interface StorageProvider {
  /** Store bytes under `key` and return the URL the storefront renders. */
  put(key: string, body: Buffer, mimeType: string): Promise<string>;
  /** Newest first. */
  list(limit: number): Promise<StoredAsset[]>;
  delete(key: string): Promise<boolean>;
}
