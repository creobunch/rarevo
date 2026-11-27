import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { fail, readJson, requestMeta, respond, str, throttle } from "@/lib/auth/route-helpers";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  const email = str(body.email).trim();
  if (!email) return fail("Enter the new email address.");
  const limited = throttle(request, "change-email");
  if (limited) return limited;
  return respond(await getAuthProvider().requestEmailChange(email, requestMeta(request)));
}
