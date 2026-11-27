import { NextResponse } from "next/server";
import { checkRateLimit, getClientIdentifier, RATE_LIMITS, rateLimitResponse } from "@/lib/security/rate-limit";
import { getSiteUrl } from "@/lib/config/store.config";
import type { AuthResult, RequestMeta } from "./auth-provider.interface";

/**
 * Shared plumbing for /api/auth/* routes.
 *
 * JSON only: a cross-site HTML form can't send application/json without a
 * CORS preflight, so requiring it blocks login/logout CSRF on these routes.
 */
export async function readJson(request: Request): Promise<Record<string, unknown> | NextResponse> {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return fail("Unsupported request.", 415);
  }
  try {
    const body = await request.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : fail("Invalid request body.", 400);
  } catch {
    return fail("Invalid request body.", 400);
  }
}

/** Throttle by client IP and, when given, by the account being targeted. */
export function throttle(request: Request, bucket: string, account?: string): Response | null {
  const ip = getClientIdentifier(request);
  for (const identifier of [ip, account ? `acct:${account.trim().toLowerCase()}` : null]) {
    if (!identifier) continue;
    const result = checkRateLimit({ name: `auth:${bucket}`, identifier, ...RATE_LIMITS.auth });
    if (!result.allowed) return rateLimitResponse(result);
  }
  return null;
}

/**
 * Links in emails use the configured site URL, never the request's Host
 * header — a spoofed Host would otherwise make password-reset emails point
 * at an attacker's site.
 */
export function requestMeta(request: Request): RequestMeta {
  return {
    origin: getSiteUrl().replace(/\/$/, ""),
    userAgent: request.headers.get("user-agent"),
    ipAddress: getClientIdentifier(request),
  };
}

export const str = (value: unknown, max = 320): string => (typeof value === "string" ? value.slice(0, max) : "");

export function fail(message: string, status = 400): NextResponse {
  return NextResponse.json({ success: false, error: { message } }, { status });
}

export function respond(result: AuthResult, extra: Record<string, unknown> = {}): NextResponse {
  return result.ok
    ? NextResponse.json({ success: true, ...extra })
    : fail(result.error, result.status ?? 400);
}
