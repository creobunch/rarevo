import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { readJson, respond, str, throttle } from "@/lib/auth/route-helpers";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  const limited = throttle(request, "change-password");
  if (limited) return limited;
  return respond(await getAuthProvider().changePassword(str(body.currentPassword, 256), str(body.newPassword, 256)));
}
