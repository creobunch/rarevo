import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { isDemoMode } from "@/lib/config/store.config";

/**
 * Small HMAC-signed tokens for server-issued capabilities (the "orders this
 * browser placed" cookie, the "link my guest orders" email link). The payload
 * is readable, not secret; the signature is what stops a client from editing
 * it.
 *
 * Key: APP_SECRET when set. Otherwise one is derived from a server-only
 * secret the deployment already has (database URL, service-role or gateway
 * key), so the feature works without new configuration and the key still
 * never reaches a browser. Rotating that source invalidates outstanding
 * tokens, which only means a customer asks for a fresh link.
 */
function signingKey(): Buffer {
  const explicit = process.env.APP_SECRET?.trim();
  if (explicit) return createHash("sha256").update(`app:${explicit}`).digest();
  const source =
    process.env.DATABASE_URL ||
    process.env.DB_PASSWORD ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.STRIPE_SECRET_KEY;
  if (source) return createHash("sha256").update(`derived:${source}`).digest();
  if (isDemoMode()) return createHash("sha256").update("demo-only-signing-key").digest();
  throw new Error("Set APP_SECRET to sign customer links.");
}

const b64 = (value: Buffer | string) => Buffer.from(value).toString("base64url");

export function signToken(purpose: string, payload: Record<string, unknown>, ttlSeconds: number): string {
  const body = b64(JSON.stringify({ ...payload, p: purpose, exp: Math.floor(Date.now() / 1000) + ttlSeconds }));
  const mac = b64(createHmac("sha256", signingKey()).update(body).digest());
  return `${body}.${mac}`;
}

/** The payload, or null when the token is malformed, forged, expired or for another purpose. */
export function verifyToken<T extends Record<string, unknown>>(purpose: string, token: string | undefined | null): T | null {
  if (!token || typeof token !== "string" || token.length > 4096) return null;
  const [body, mac] = token.split(".");
  if (!body || !mac) return null;
  const expected = createHmac("sha256", signingKey()).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    if (payload.p !== purpose || typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
    return payload as T;
  } catch {
    return null;
  }
}
