import { NextResponse } from "next/server";
import { getAuthProvider } from "@/lib/auth/auth.factory";
import { OrderClaimService } from "@/services/order-claim.service";
import { fail, readJson, requestMeta, str, throttle } from "@/lib/auth/route-helpers";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (body instanceof NextResponse) return body;
  const name = str(body.name, 120).trim();
  const email = str(body.email).trim();
  const password = str(body.password, 256);
  if (!name) return fail("Please enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");

  const limited = throttle(request, "register", email);
  if (limited) return limited;

  const provider = getAuthProvider();
  const result = await provider.signUp({ name, email, password }, requestMeta(request));
  if (result.ok && !result.needsConfirmation) {
    // "I just ordered, now I'll make an account": that order comes along.
    const userId = await provider.getSessionUserId();
    if (userId) await OrderClaimService.claimBrowserOrders(userId);
  }
  return result.ok
    ? NextResponse.json({ success: true, needsConfirmation: Boolean(result.needsConfirmation) })
    : fail(result.error, result.status ?? 400);
}
