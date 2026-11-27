import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { readJson, requestMeta, respond, str, throttle } from "@/lib/auth/route-helpers";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  const limited = throttle(request, "reset");
  if (limited) return limited;
  const token = str(body.token, 200) || null;
  return respond(await getAuthProvider().resetPassword(token, str(body.password, 256), requestMeta(request)));
}
