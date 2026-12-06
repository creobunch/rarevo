import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { CartService } from "../src/services/cart.service";
import { ShippingService } from "../src/services/shipping.service";
import { PaymentFactory } from "../src/lib/payments/payment.factory";
import { RepositoryFactory } from "../src/repositories/repository.factory";
import {
  MockProductRepository,
  MockCartRepository,
  MockCouponRepository,
  MockSettingsRepository,
  MockOrderRepository,
  resetMockData,
  mockData,
} from "./__mocks__/repositories";

/**
 * Delivery charges and cash on delivery.
 *
 * The cases that matter are the ones where money changes: a welcome offer that
 * can be claimed twice is a leak, and a payment method that reports success
 * without taking payment is worse.
 */
describe("Commerce Core: delivery charges", () => {
  beforeEach(() => {
    RepositoryFactory.setOverride("ProductRepository", new MockProductRepository());
    RepositoryFactory.setOverride("CartRepository", new MockCartRepository());
    RepositoryFactory.setOverride("CouponRepository", new MockCouponRepository());
    RepositoryFactory.setOverride("SettingsRepository", new MockSettingsRepository());
    RepositoryFactory.setOverride("OrderRepository", new MockOrderRepository());
    resetMockData();

    mockData.settings.shipping = {
      flat_rate: 18,
      free_shipping_threshold: 200,
      first_order_free_delivery: true,
      zones: [
        {
          id: "zone-uae-standard",
          name: "UAE Standard Delivery",
          rate: 18,
          free_threshold: 200,
          estimated_days: "2-3 Business Days",
        },
      ],
    } as any;
  });

  it("charges the configured flat rate below the free-delivery threshold", async () => {
    const calc = await ShippingService.calculateShipping(120, "zone-uae-standard");
    expect(calc.shippingAmount).toBe(18);
    expect(calc.isFree).toBe(false);
    expect(calc.freeReason).toBe(null);
  });

  it("waives the charge once the basket clears the threshold", async () => {
    const calc = await ShippingService.calculateShipping(200, "zone-uae-standard");
    expect(calc.shippingAmount).toBe(0);
    expect(calc.freeReason).toBe("threshold");
  });

  it("waives the charge on a first order below the threshold", async () => {
    const calc = await ShippingService.calculateShipping(120, "zone-uae-standard", {
      isFirstOrder: true,
    });
    expect(calc.shippingAmount).toBe(0);
    expect(calc.freeReason).toBe("first_order");
  });

  it("credits the basket threshold rather than the welcome offer when both apply", async () => {
    // The shopper should be told about the saving they can repeat, not the
    // one-time one, when the order qualifies either way.
    const calc = await ShippingService.calculateShipping(250, "zone-uae-standard", {
      isFirstOrder: true,
    });
    expect(calc.freeReason).toBe("threshold");
  });

  it("ignores the welcome offer when the store has not enabled it", async () => {
    (mockData.settings.shipping as any).first_order_free_delivery = false;
    const calc = await ShippingService.calculateShipping(120, "zone-uae-standard", {
      isFirstOrder: true,
    });
    expect(calc.shippingAmount).toBe(18);
    expect(calc.freeReason).toBe(null);
  });

  it("quotes the normal rate for an unidentified shopper, and free once a new email is given", async () => {
    // An AED 85 basket, deliberately below the AED 200 free-delivery
    // threshold, so the welcome offer is the only thing that can waive it.
    const product = mockData.products[1];
    product.stock_quantity = 100;
    const line = [{ productId: product.id, quantity: 1 }];

    // The cart page: nobody has said who they are, so nothing is promised.
    const anonymous = await CartService.calculateCart(line);
    expect(anonymous.shipping.amount).toBe(18);

    // Checkout, with an email that has never ordered.
    const identified = await CartService.calculateCart(line, undefined, undefined, undefined, {
      email: "new.customer@example.com",
    });
    expect(identified.shipping.amount).toBe(0);
    expect(identified.shipping.freeReason).toBe("first_order");
  });

  it("charges delivery again once that email has an order against it", async () => {
    const product = mockData.products[1];
    product.stock_quantity = 100;
    const line = [{ productId: product.id, quantity: 1 }];

    mockData.orders.push({
      id: "ord_prior",
      order_number: "ORD-000000001",
      user_id: null,
      guest_email: "returning@example.com",
      guest_phone: "+971 56 557 5999",
    } as any);

    const byEmail = await CartService.calculateCart(line, undefined, undefined, undefined, {
      email: "returning@example.com",
    });
    expect(byEmail.shipping.amount).toBe(18);

    // And the same customer cannot reclaim it by reformatting their phone.
    const byPhone = await CartService.calculateCart(line, undefined, undefined, undefined, {
      phone: "0565575999",
    });
    expect(byPhone.shipping.amount).toBe(18);
  });
});

describe("Payments: cash on delivery", () => {
  const originalDefault = process.env.DEFAULT_PAYMENT_PROVIDER;
  const originalFlag = process.env.PAYMENT_COD_ENABLED;

  beforeEach(() => {
    PaymentFactory.reset();
  });

  afterEach(() => {
    process.env.DEFAULT_PAYMENT_PROVIDER = originalDefault;
    if (originalFlag === undefined) delete process.env.PAYMENT_COD_ENABLED;
    else process.env.PAYMENT_COD_ENABLED = originalFlag;
    PaymentFactory.reset();
  });

  it("refuses cash on delivery unless the deployment enabled it", () => {
    process.env.DEFAULT_PAYMENT_PROVIDER = "stripe";
    delete process.env.PAYMENT_COD_ENABLED;
    expect(() => PaymentFactory.getProvider("cod")).toThrow(/not enabled/i);
  });

  it("serves the cash-on-delivery provider when enabled alongside a gateway", () => {
    process.env.DEFAULT_PAYMENT_PROVIDER = "stripe";
    process.env.PAYMENT_COD_ENABLED = "true";
    expect(PaymentFactory.getProvider("cod").name).toBe("cod");
  });

  it("never reports a cash-on-delivery payment as verified", async () => {
    process.env.DEFAULT_PAYMENT_PROVIDER = "cod";
    const provider = PaymentFactory.getProvider("cod");

    const init = await provider.createPayment({
      order: { id: "o1", order_number: "ORD-123456789" } as any,
      amount: 150,
      currency: "AED",
      customer: { name: "A Customer", email: "a@example.com" },
    });
    expect(init.providerOrderId).toBe("cod_ORD-123456789");

    // There is no signature to check, so "captured" would let anyone mark an
    // unpaid order as paid by calling the verify endpoint.
    const verified = await provider.verifyPayment({ orderId: "o1", paymentId: "x" });
    expect(verified.isSuccessful).toBe(false);
    expect(verified.status).toBe("pending");
  });
});
