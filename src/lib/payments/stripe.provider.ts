import crypto from "crypto";
import {
  CreatePaymentParams,
  PaymentInitResult,
  PaymentProvider,
  PaymentRefundResult,
  PaymentVerificationResult,
  RefundPaymentParams,
  VerifyPaymentParams,
  WebhookResult,
} from "./payment-provider.interface";
import { getSiteUrl, getStoreDisplayName } from "@/lib/config/store.config";

const STRIPE_API = "https://api.stripe.com/v1";

/** Stripe signs `${timestamp}.${body}`; reject events older than this. */
const WEBHOOK_TOLERANCE_SECONDS = 300;

/** Currencies Stripe charges in whole units (no minor unit). */
const ZERO_DECIMAL = new Set(["BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]);

export function toMinorUnits(amount: number, currency: string): number {
  return ZERO_DECIMAL.has(currency.toUpperCase()) ? Math.round(amount) : Math.round(amount * 100);
}

function fromMinorUnits(amount: number, currency: string): number {
  return ZERO_DECIMAL.has(currency.toUpperCase()) ? amount : amount / 100;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a || "", "utf8");
  const bufB = Buffer.from(b || "", "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Stripe Checkout (hosted payment page).
 *
 * The shopper is redirected to Stripe, which shows cards plus Apple Pay and
 * Google Pay (enabled per account in the Stripe dashboard). Stripe returns the
 * shopper to /api/payments/stripe/return, which re-reads the session from
 * Stripe server-side — nothing the browser sends is trusted as proof of
 * payment. The webhook settles orders whose shopper never came back.
 *
 * Uses the REST API directly (no SDK dependency), like the Razorpay provider.
 */
export class StripeProvider implements PaymentProvider {
  readonly name = "stripe";
  private secretKey: string;
  private webhookSecret: string;

  constructor() {
    this.secretKey = process.env.STRIPE_SECRET_KEY || "";
    this.webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";
  }

  private async request(method: "GET" | "POST", path: string, form?: URLSearchParams) {
    if (!this.secretKey) {
      throw new Error("Stripe is not configured: STRIPE_SECRET_KEY is required.");
    }
    const response = await fetch(`${STRIPE_API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      },
      body: form?.toString(),
      cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(`Stripe ${path} failed: ${data?.error?.message || response.status}`);
    }
    return data;
  }

  async createPayment(params: CreatePaymentParams): Promise<PaymentInitResult> {
    const site = getSiteUrl().replace(/\/$/, "");
    const currency = params.currency.toLowerCase();
    const orderNumber = params.order.order_number;

    const form = new URLSearchParams({
      mode: "payment",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": currency,
      "line_items[0][price_data][unit_amount]": String(toMinorUnits(params.amount, currency)),
      "line_items[0][price_data][product_data][name]": `${getStoreDisplayName()} order ${orderNumber}`,
      client_reference_id: params.order.id,
      "metadata[order_id]": params.order.id,
      "metadata[order_number]": orderNumber,
      "payment_intent_data[metadata][order_id]": params.order.id,
      "payment_intent_data[metadata][order_number]": orderNumber,
      success_url: `${site}/api/payments/stripe/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/checkout?payment=cancelled`,
    });
    if (params.customer.email) form.set("customer_email", params.customer.email);

    const session = await this.request("POST", "/checkout/sessions", form);

    return {
      provider: this.name,
      providerOrderId: session.id,
      amount: params.amount,
      currency: params.currency,
      clientPayload: { sessionId: session.id, url: session.url },
    };
  }

  /**
   * `providerOrderId` is the Checkout Session id. The session is fetched from
   * Stripe, so a forged id or an unpaid session can never verify.
   */
  async verifyPayment(params: VerifyPaymentParams): Promise<PaymentVerificationResult> {
    const sessionId = params.providerOrderId || "";
    if (!sessionId.startsWith("cs_")) {
      return { isSuccessful: false, transactionId: "", status: "failed", error: "Invalid Stripe session id" };
    }

    try {
      const session = await this.request("GET", `/checkout/sessions/${encodeURIComponent(sessionId)}`);
      const paid = session.payment_status === "paid";
      return {
        isSuccessful: paid,
        transactionId: typeof session.payment_intent === "string" ? session.payment_intent : sessionId,
        providerOrderId: session.id,
        status: paid ? "captured" : "pending",
        rawResponse: { orderId: session.metadata?.order_id, orderNumber: session.metadata?.order_number },
        error: paid ? undefined : "Payment not completed",
      };
    } catch (err: any) {
      return { isSuccessful: false, transactionId: "", providerOrderId: sessionId, status: "failed", error: err.message };
    }
  }

  async refundPayment(params: RefundPaymentParams): Promise<PaymentRefundResult> {
    const intent = await this.request("GET", `/payment_intents/${encodeURIComponent(params.paymentId)}`);
    const form = new URLSearchParams({
      payment_intent: params.paymentId,
      amount: String(toMinorUnits(params.amount, intent.currency)),
      reason: "requested_by_customer",
    });
    const refund = await this.request("POST", "/refunds", form);
    return {
      isSuccessful: refund.status === "succeeded" || refund.status === "pending",
      refundId: refund.id,
      amount: fromMinorUnits(refund.amount, refund.currency),
      status: refund.status,
    };
  }

  async handleWebhook(rawBody: string, signature: string): Promise<WebhookResult> {
    if (!this.webhookSecret) {
      throw new Error("Stripe webhook rejected: STRIPE_WEBHOOK_SECRET is not configured");
    }

    const parts = Object.fromEntries(
      signature.split(",").map((kv) => kv.split("=") as [string, string])
    );
    const timestamp = Number(parts.t);
    const v1s = signature
      .split(",")
      .filter((kv) => kv.startsWith("v1="))
      .map((kv) => kv.slice(3));
    if (!timestamp || v1s.length === 0) throw new Error("Stripe webhook signature missing");
    if (Math.abs(Date.now() / 1000 - timestamp) > WEBHOOK_TOLERANCE_SECONDS) {
      throw new Error("Stripe webhook timestamp outside tolerance");
    }

    const expected = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(`${timestamp}.${rawBody}`)
      .digest("hex");
    if (!v1s.some((sig) => safeEqual(expected, sig))) {
      throw new Error("Stripe webhook signature verification failed");
    }

    const event = JSON.parse(rawBody);
    const session = event.data?.object ?? {};
    const settled =
      event.type === "checkout.session.async_payment_succeeded" ||
      (event.type === "checkout.session.completed" && session.payment_status === "paid");
    const failed = event.type === "checkout.session.async_payment_failed";

    return {
      isHandled: event.type?.startsWith("checkout.session.") ?? false,
      eventType: event.type,
      orderId: session.metadata?.order_id,
      // Session id is what the order's payment record stores; it binds the
      // event to the order in confirmOrderPayment.
      paymentId: session.id,
      status: settled ? "captured" : failed ? "failed" : "pending",
      rawPayload: { eventId: event.id, paymentIntent: session.payment_intent },
    };
  }
}
