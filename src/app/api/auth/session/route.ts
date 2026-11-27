import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";

/** Whether this browser holds a valid session (e.g. a Supabase recovery session). */
export async function GET() {
  const userId = await getAuthProvider().getSessionUserId();
  return NextResponse.json({ signedIn: Boolean(userId) }, { headers: { "Cache-Control": "no-store" } });
}
