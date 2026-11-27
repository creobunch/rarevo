import crypto from "crypto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { StripeProvider, toMinorUnits } from "../src/lib/payments/stripe.provider";
import { PaymentFactory } from "../src/lib/payments/payment.factory";

function sign(body: string, secret: string, t = Math.floor(Date.now() / 1000)) {
  const v1 = crypto.createHmac("sha256", secret).update(`${t}.${body}`).digest("hex");
  return `t=${t},v1=${v1}`;
}

describe("Stripe provider", () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test";
    PaymentFactory.reset();
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it("is selectable through the factory", () => {
    expect(PaymentFactory.getProvider("stripe").name).toBe("stripe");
  });

  it("converts AED to fils", () => {
    expect(toMinorUnits(59, "aed")).toBe(5900);
    expect(toMinorUnits(59.99, "AED")).toBe(5999);
    expect(toMinorUnits(500, "JPY")).toBe(500);
  });

  it("accepts a correctly signed paid checkout event", async () => {
    const body = JSON.stringify({
      id: "evt_1",
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "paid", metadata: { order_id: "ord-1" } } },
    });
    const result = await new StripeProvider().handleWebhook(body, sign(body, "whsec_test"));
    expect(result.status).toBe("captured");
    expect(result.orderId).toBe("ord-1");
    expect(result.paymentId).toBe("cs_test_1");
  });

  it("SECURITY: rejects a forged webhook signature", async () => {
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: {} } });
    await expect(new StripeProvider().handleWebhook(body, sign(body, "wrong"))).rejects.toThrow();
  });

  it("SECURITY: rejects a replayed (stale) webhook", async () => {
    const body = JSON.stringify({ id: "evt_1", type: "checkout.session.completed", data: { object: {} } });
    const old = Math.floor(Date.now() / 1000) - 3600;
    await expect(new StripeProvider().handleWebhook(body, sign(body, "whsec_test", old))).rejects.toThrow();
  });

  it("SECURITY: webhooks fail closed without a signing secret", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const body = "{}";
    await expect(new StripeProvider().handleWebhook(body, sign(body, ""))).rejects.toThrow();
  });

  it("does not verify an unpaid session", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ id: "cs_test_1", payment_status: "unpaid", metadata: {} })))
    );
    const result = await new StripeProvider().verifyPayment({ orderId: "", paymentId: "", providerOrderId: "cs_test_1" });
    expect(result.isSuccessful).toBe(false);
  });

  it("verifies a paid session read from Stripe", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({ id: "cs_test_1", payment_status: "paid", payment_intent: "pi_1", metadata: { order_id: "ord-1", order_number: "LC-1" } })
        )
      )
    );
    const result = await new StripeProvider().verifyPayment({ orderId: "", paymentId: "", providerOrderId: "cs_test_1" });
    expect(result.isSuccessful).toBe(true);
    expect(result.transactionId).toBe("pi_1");
    expect(result.rawResponse.orderNumber).toBe("LC-1");
  });

  it("SECURITY: rejects a non-session id without calling Stripe", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const result = await new StripeProvider().verifyPayment({ orderId: "", paymentId: "", providerOrderId: "../../charges" });
    expect(result.isSuccessful).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
