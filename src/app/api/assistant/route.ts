import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AssistantService } from "@/services/assistant.service";
import { checkRateLimit, getClientIdentifier, rateLimitResponse } from "@/lib/security/rate-limit";

/**
 * POST /api/assistant — one reply from the shopping assistant.
 *
 * Rate-limited per client: every message costs a model call.
 */
export async function POST(request: NextRequest) {
  const limit = checkRateLimit({
    name: "assistant",
    identifier: getClientIdentifier(request),
    limit: 40,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.allowed) return rateLimitResponse(limit);

  try {
    const reply = await AssistantService.reply(await request.json());
    return NextResponse.json({ success: true, reply });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "That message could not be sent." } },
        { status: 400 }
      );
    }
    if ((error as Error)?.message === "ASSISTANT_DISABLED") {
      return NextResponse.json({ success: false, error: { code: "DISABLED", message: "Chat is not available." } }, { status: 404 });
    }
    console.error("[assistant] failed:", error);
    return NextResponse.json(
      { success: false, error: { code: "ASSISTANT_FAILED", message: "Sorry, I couldn't answer just now. Please try again." } },
      { status: 502 }
    );
  }
}
