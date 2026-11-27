import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CheckoutLeadService } from "@/services/checkout-lead.service";
import { getSessionUserId } from "@/lib/auth/session";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/security/rate-limit";

/**
 * Checkout autosave: what the shopper has typed so far, so the store can
 * follow up if they leave without ordering. Called debounced while typing and
 * once more (sendBeacon) when the tab is hidden, hence the generous limit.
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit({
    name: "checkout-lead",
    identifier: getClientIdentifier(request),
    limit: 120,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.allowed) return rateLimitResponse(limit);

  try {
    const body = JSON.parse((await request.text()) || "{}");
    const saved = await CheckoutLeadService.saveDraft(body, await getSessionUserId());
    return NextResponse.json({ success: true, data: { saved } });
  } catch (error) {
    if (error instanceof z.ZodError || error instanceof SyntaxError) {
      return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid draft." } }, { status: 400 });
    }
    console.error("[checkout-lead] save failed:", error);
    return NextResponse.json({ success: false, error: { code: "SAVE_FAILED", message: "Could not save." } }, { status: 500 });
  }
}
