import { NextRequest, NextResponse } from "next/server";
import { PaymentFactory } from "@/lib/payments/payment.factory";
import { OrderService } from "@/services/order.service";
import { getSiteUrl } from "@/lib/config/store.config";

/**
 * Stripe Checkout success_url. The session id in the query is only a lookup
 * key: the provider re-reads the session from Stripe, and confirmOrderPayment
 * binds that session to the order's stored payment record.
 */
export async function GET(request: NextRequest) {
  const site = getSiteUrl().replace(/\/$/, "");
  const sessionId = request.nextUrl.searchParams.get("session_id") || "";

  try {
    const verification = await PaymentFactory.getProvider("stripe").verifyPayment({
      orderId: "",
      paymentId: "",
      providerOrderId: sessionId,
    });

    const orderId = verification.rawResponse?.orderId as string | undefined;
    const orderNumber = verification.rawResponse?.orderNumber as string | undefined;
    if (!verification.isSuccessful || !orderId || !orderNumber) {
      return NextResponse.redirect(`${site}/checkout?payment=failed`, 303);
    }

    await OrderService.confirmOrderPayment(orderId, verification.transactionId, "stripe", undefined, sessionId);
    return NextResponse.redirect(`${site}/checkout/success/${encodeURIComponent(orderNumber)}?paid=1`, 303);
  } catch (error) {
    console.error("[Stripe Return Error]", error);
    return NextResponse.redirect(`${site}/checkout?payment=failed`, 303);
  }
}
