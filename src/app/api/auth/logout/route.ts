import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { readJson } from "@/lib/auth/route-helpers";

/** Sign out this device, or every device with { "scope": "global" }. */
export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  await getAuthProvider().signOut(body.scope === "global" ? "global" : "local");
  return NextResponse.json({ success: true });
}
