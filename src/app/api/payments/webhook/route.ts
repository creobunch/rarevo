import { NextRequest, NextResponse } from "next/server";
import { PaymentFactory } from "@/lib/payments/payment.factory";
import { OrderService } from "@/services/order.service";
import { RepositoryFactory } from "@/repositories/repository.factory";

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    // One endpoint serves every gateway; the signature header names the sender.
    const headers = Object.fromEntries(request.headers);
    const stripeSignature = headers["stripe-signature"];
    const providerName = stripeSignature ? "stripe" : "razorpay";
    const signature = stripeSignature || headers["x-razorpay-signature"] || "";
    const provider = PaymentFactory.getProvider(providerName);

    const webhookResult = await provider.handleWebhook(rawBody, signature, headers);

    if (webhookResult.isHandled && webhookResult.orderId) {
      const eventId =
        (providerName === "razorpay" ? webhookResult.paymentId : webhookResult.rawPayload?.eventId) ||
        `${webhookResult.orderId}_${Date.now()}`;

      // Idempotency: a gateway retry of an event we already handled is a no-op.
      const firstDelivery = await RepositoryFactory.getOrderRepository().recordProcessedWebhook(
        providerName,
        eventId,
        webhookResult.status || "unknown",
        JSON.parse(rawBody)
      );
      if (!firstDelivery) {
        console.log(`[Webhook] Event ${eventId} already processed.`);
        return NextResponse.json({ success: true, status: "already_processed" });
      }

      if (webhookResult.status === "captured") {
        await OrderService.confirmOrderPayment(
          webhookResult.orderId,
          webhookResult.paymentId || "webhook_captured",
          `${providerName}_webhook`,
          undefined,
          // Stripe events carry the Checkout Session id, which binds the event
          // to the order.
          providerName === "stripe" ? webhookResult.paymentId : undefined
        );
      }
    }

    return NextResponse.json({ success: true, status: "webhook_received" });
  } catch (error: any) {
    console.error("[Webhook Error]", error);
    // Do not echo internal error text to an unauthenticated caller.
    return NextResponse.json(
      { success: false, error: { code: "WEBHOOK_FAILED", message: "Webhook rejected" } },
      { status: 400 }
    );
  }
}
