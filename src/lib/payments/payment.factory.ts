import { isDemoMode } from "@/lib/config/store.config";
import { CashOnDeliveryProvider } from "./cod.provider";
import { MockPaymentProvider } from "./mock.provider";
import { PaymentProvider } from "./payment-provider.interface";
import { RazorpayProvider } from "./razorpay.provider";
import { StripeProvider } from "./stripe.provider";

/**
 * The largest order total cash on delivery may be used for, or null for no
 * limit. A store selling high-value pieces usually takes payment online above
 * a certain amount; the checkout reads the same figure to hide the option.
 */
export function cashOnDeliveryMaxAmount(): number | null {
  const raw = Number(process.env.NEXT_PUBLIC_PAYMENT_COD_MAX_AMOUNT || process.env.PAYMENT_COD_MAX_AMOUNT || "");
  return Number.isFinite(raw) && raw > 0 ? raw : null;
}

const SUPPORTED_PROVIDERS = ["razorpay", "stripe", "cod", "mock", "manual"] as const;

/**
 * Is cash on delivery offered?
 *
 * `PAYMENT_COD_ENABLED=true`, or COD configured as the store's default
 * provider. Both the server and the checkout UI read the same decision, so the
 * option can never be shown without being accepted, or accepted without being
 * shown.
 */
export function isCashOnDeliveryEnabled(): boolean {
  if ((process.env.DEFAULT_PAYMENT_PROVIDER || "").toLowerCase() === "cod") return true;
  const flag = (process.env.PAYMENT_COD_ENABLED || process.env.NEXT_PUBLIC_PAYMENT_COD_ENABLED || "").toLowerCase();
  return flag === "true" || flag === "1";
}

export class PaymentFactory {
  private static providers: Map<string, PaymentProvider> = new Map();

  /**
   * Resolve a payment provider by name.
   *
   * The name may originate from a checkout request body, so the mock provider
   * — which approves every payment — is only selectable when the deployment
   * has explicitly opted into demo mode (AGENTS.md sections 5 and 6).
   */
  public static getProvider(name?: string): PaymentProvider {
    const configuredDefault = (process.env.DEFAULT_PAYMENT_PROVIDER || "razorpay").toLowerCase();
    let requested = (name || configuredDefault).toLowerCase();

    if (!SUPPORTED_PROVIDERS.includes(requested as (typeof SUPPORTED_PROVIDERS)[number])) {
      throw new Error(`Unsupported payment provider: ${requested}`);
    }

    // Cash on delivery lets an order through with no money taken, so it is a
    // deployment decision, not something a request body can turn on: a store
    // that has not enabled it cannot be made to accept unpaid orders.
    if (requested === "cod" && !isCashOnDeliveryEnabled() && configuredDefault !== "cod") {
      throw new Error("Cash on delivery is not enabled for this store.");
    }

    const wantsMock = requested === "mock" || requested === "manual";
    if (wantsMock && !isDemoMode() && configuredDefault !== "mock" && configuredDefault !== "manual") {
      throw new Error(
        "The simulated payment gateway is disabled. Set APP_MODE=demo to enable it for previews."
      );
    }

    // Normalise the cache key so unknown/aliased names cannot bypass the cache.
    const key = wantsMock ? "mock" : requested;

    if (!this.providers.has(key)) {
      switch (key) {
        case "razorpay":
          this.providers.set(key, new RazorpayProvider());
          break;
        case "stripe":
          this.providers.set(key, new StripeProvider());
          break;
        case "cod":
          this.providers.set(key, new CashOnDeliveryProvider());
          break;
        default:
          this.providers.set("mock", new MockPaymentProvider());
          break;
      }
    }

    return this.providers.get(key)!;
  }

  /** Test helper: drop cached provider instances. */
  public static reset(): void {
    this.providers.clear();
  }
}
