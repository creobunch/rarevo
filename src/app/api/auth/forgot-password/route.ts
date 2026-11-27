import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { fail, readJson, requestMeta, str, throttle } from "@/lib/auth/route-helpers";

/** Always answers the same way, so it can't reveal which emails have accounts. */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  const email = str(body.email).trim();
  if (!email) return fail("Enter your email address.");

  const limited = throttle(request, "forgot", email);
  if (limited) return limited;

  try {
    await getAuthProvider().requestPasswordReset(email, requestMeta(request));
  } catch (error) {
    console.error("[auth/forgot-password]", (error as Error).message);
    return fail("We could not send the email right now. Please try again shortly.", 503);
  }
  return NextResponse.json({ success: true });
}
