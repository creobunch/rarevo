import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { LeadCaptureService } from "@/services/lead-capture.service";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/security/rate-limit";

/**
 * Customer enquiries: contact form, product requests, out-of-stock and
 * wholesale enquiries. Rate-limited because each one emails staff.
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit({
    name: "enquiries",
    identifier: getClientIdentifier(request),
    limit: 6,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.allowed) return rateLimitResponse(limit);

  try {
    await LeadCaptureService.submitEnquiry(await request.json());
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: error.issues[0]?.message || "Check the form." } },
        { status: 400 }
      );
    }
    const code = (error as Error)?.message;
    if (code === "PRODUCT_NOT_FOUND" || code === "PRODUCT_NAME_REQUIRED") {
      return NextResponse.json(
        { success: false, error: { code, message: "Tell us which product you are looking for." } },
        { status: 400 }
      );
    }
    console.error("[enquiries] failed:", error);
    return NextResponse.json(
      { success: false, error: { code: "ENQUIRY_FAILED", message: "Could not send your message. Please try again." } },
      { status: 500 }
    );
  }
}
