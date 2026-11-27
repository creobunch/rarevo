import { StorageProvider, StoredAsset } from "./storage-provider.interface";

/**
 * Supabase Storage. The bucket (SUPABASE_STORAGE_BUCKET) must be public so
 * that <Image> can render the returned URL without a signed request.
 */
function requireConfig(): { baseUrl: string; serviceKey: string; bucket: string } {
  const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "ecommerce-assets";

  // Absence of configuration is a misconfiguration, never a licence to
  // silently succeed with a fabricated URL.
  if (!baseUrl || !serviceKey) {
    throw new Error(
      "Storage is not configured: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must both be set."
    );
  }

  return { baseUrl, serviceKey, bucket };
}

function authHeaders(serviceKey: string): Record<string, string> {
  return { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey };
}

function publicUrlFor(baseUrl: string, bucket: string, key: string): string {
  return `${baseUrl}/storage/v1/object/public/${bucket}/${encodeURI(key)}`;
}

export class SupabaseStorageProvider implements StorageProvider {
  async put(key: string, body: Buffer, mimeType: string): Promise<string> {
    const { baseUrl, serviceKey, bucket } = requireConfig();
    const res = await fetch(`${baseUrl}/storage/v1/object/${bucket}/${encodeURI(key)}`, {
      method: "POST",
      headers: {
        ...authHeaders(serviceKey),
        "Content-Type": mimeType,
        "cache-control": "public, max-age=31536000, immutable",
      },
      body: new Uint8Array(body),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Upload failed (${res.status}). ${detail}`.trim());
    }
    return publicUrlFor(baseUrl, bucket, key);
  }

  async list(limit: number): Promise<StoredAsset[]> {
    const { baseUrl, serviceKey, bucket } = requireConfig();

    const res = await fetch(`${baseUrl}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: { ...authHeaders(serviceKey), "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix: "",
        limit,
        sortBy: { column: "created_at", order: "desc" },
      }),
      cache: "no-store",
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      throw new Error(`Could not list assets (${res.status}). ${detail}`.trim());
    }

    const rows = (await res.json()) as Array<{
      name: string;
      updated_at?: string | null;
      metadata?: { size?: number; mimetype?: string } | null;
    }>;

    return rows
      // Supabase returns a placeholder row for empty folders; it has no metadata.
      .filter((row) => row.name && row.metadata)
      .map((row) => ({
        key: row.name,
        url: publicUrlFor(baseUrl, bucket, row.name),
        size: row.metadata?.size ?? 0,
        mimeType: row.metadata?.mimetype ?? "application/octet-stream",
        updatedAt: row.updated_at ?? null,
      }));
  }

  async delete(key: string): Promise<boolean> {
    const { baseUrl, serviceKey, bucket } = requireConfig();
    const res = await fetch(`${baseUrl}/storage/v1/object/${bucket}`, {
      method: "DELETE",
      headers: { ...authHeaders(serviceKey), "Content-Type": "application/json" },
      body: JSON.stringify({ prefixes: [key] }),
    });
    return res.ok;
  }
}
