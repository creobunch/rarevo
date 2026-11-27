import { NextRequest, NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth/session";
import { OrderClaimService } from "@/services/order-claim.service";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/security/rate-limit";

/**
 * POST: email the signed-in customer a link that adds orders they placed as a
 * guest (same email) to their account.
 * GET ?token=: the link itself. Must be opened while signed in to the account
 * it was sent to; anyone else gets nothing.
 */
export async function POST(request: NextRequest) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ success: false, error: { code: "UNAUTHORIZED", message: "Please sign in." } }, { status: 401 });
  }
  const limit = checkRateLimit({ name: "link-guest-orders", identifier: `${userId}:${getClientIdentifier(request)}`, limit: 3, windowMs: 60 * 60 * 1000 });
  if (!limit.allowed) return rateLimitResponse(limit);

  try {
    await OrderClaimService.sendLinkEmail(userId);
  } catch (error) {
    console.error("[link-guest-orders] email failed:", error);
    return NextResponse.json({ success: false, error: { code: "EMAIL_FAILED", message: "We couldn't send the email. Please try again later." } }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") ?? "";
  const userId = await getSessionUserId();
  if (!userId) {
    const back = `/api/account/orders/link?token=${encodeURIComponent(token)}`;
    return NextResponse.redirect(new URL(`/login?redirectTo=${encodeURIComponent(back)}`, request.url));
  }
  const attached = await OrderClaimService.confirmLink(token, userId);
  const outcome = attached === null ? "invalid" : String(attached);
  return NextResponse.redirect(new URL(`/account/orders?linked=${outcome}`, request.url));
}
