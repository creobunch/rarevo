import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { OrderClaimService } from "@/services/order-claim.service";
import { fail, readJson, requestMeta, respond, str, throttle } from "@/lib/auth/route-helpers";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  const email = str(body.email).trim();
  const password = str(body.password, 256);
  if (!email || !password) return fail("Enter your email and password.");

  const limited = throttle(request, "login", email);
  if (limited) return limited;

  const provider = getAuthProvider();
  const result = await provider.signIn(email, password, requestMeta(request));
  if (result.ok) {
    // Orders this browser placed as a guest join the account it signs in to.
    const userId = await provider.getSessionUserId();
    if (userId) await OrderClaimService.claimBrowserOrders(userId);
  }
  return respond(result);
}
