import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { isVipMember } from "@/lib/commerce/members";

/** The visitor's membership: signed in, and a Rarevo VIP. Never cached. */
export async function GET() {
  const user = await getSessionUser().catch(() => null);
  return NextResponse.json(
    { signedIn: Boolean(user), vip: isVipMember(user), name: user?.name ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
