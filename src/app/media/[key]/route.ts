import { readFile } from "node:fs/promises";
import { NextResponse } from "next/server";
import { filePathFor, isSafeKey, mimeTypeFor } from "@/lib/storage/local-storage.provider";

/**
 * Serves files uploaded to local storage (STORAGE_PROVIDER=local).
 *
 * Keys are unique per upload and never rewritten, so responses are cached as
 * immutable. Only image types are served: anything else under STORAGE_DIR is
 * not ours to publish.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const mimeType = mimeTypeFor(key);
  if (!isSafeKey(key) || !mimeType.startsWith("image/")) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const body = await readFile(filePathFor(key));
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "Content-Type": mimeType,
        "Content-Length": String(body.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return new NextResponse("Not found", { status: 404 });
    }
    throw error;
  }
}
