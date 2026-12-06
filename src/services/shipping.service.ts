import { RepositoryFactory } from "@/repositories/repository.factory";

export interface ShippingMethod {
  id: string;
  name: string;
  rate: number;
  free_threshold?: number;
  estimated_days?: string;
}

/** Why a delivery charge came out at zero, so the UI can say which promise applied. */
export type FreeShippingReason = "threshold" | "first_order" | "no_charge" | null;

export interface ShippingCalculation {
  selectedMethod: ShippingMethod;
  shippingAmount: number;
  isFree: boolean;
  freeReason: FreeShippingReason;
  availableMethods: ShippingMethod[];
}

export interface ShippingContext {
  /**
   * True when this shopper has never placed an order before. Resolved on the
   * server from account id / email / phone — never taken from the browser.
   */
  isFirstOrder?: boolean;
}

export class ShippingService {
  /**
   * Get all active shipping zones / methods configured in store settings
   */
  static async getShippingMethods(): Promise<ShippingMethod[]> {
    const repo = RepositoryFactory.getSettingsRepository();
    const settings = await repo.getByKey("shipping");
    const shippingConfig = settings?.value || {};
    // Region-neutral fallback for a store that has not configured shipping
    // yet. Real rates are set in Admin -> Settings; naming a country here would
    // ship one market's assumptions to every client (AGENTS.md 9, 25).
    return shippingConfig.zones || [
      {
        id: "zone-standard",
        name: "Standard Delivery",
        rate: 0,
        free_threshold: undefined,
        estimated_days: "3-5 Business Days",
      },
    ];
  }

  /**
   * Is "first order ships free" switched on for this store?
   *
   * A welcome offer, configured in Admin -> Settings rather than hard-coded,
   * so a store that does not run one is unaffected.
   */
  static async isFirstOrderFreeDeliveryEnabled(): Promise<boolean> {
    const repo = RepositoryFactory.getSettingsRepository();
    const settings = await repo.getByKey("shipping");
    return Boolean(settings?.value?.first_order_free_delivery);
  }

  /**
   * Calculate shipping rate for a cart subtotal and selected method ID
   */
  static async calculateShipping(
    subtotal: number,
    selectedMethodId?: string,
    context: ShippingContext = {}
  ): Promise<ShippingCalculation> {
    const methods = await this.getShippingMethods();
    let method = methods.find((m) => m.id === selectedMethodId);

    // Fallback to first available method if none selected or invalid
    if (!method && methods.length > 0) {
      method = methods[0];
    }

    if (!method) {
      const fallback: ShippingMethod = {
        id: "zone-default",
        name: "Standard Delivery",
        rate: 0,
      };
      return {
        selectedMethod: fallback,
        shippingAmount: 0,
        isFree: true,
        freeReason: "no_charge",
        availableMethods: [fallback],
      };
    }

    const rate = Number(method.rate) || 0;

    // Order of precedence is deliberate: the basket threshold is checked
    // first, so a shopper who clears it is told about the saving they can
    // repeat on every future order, rather than about a one-time welcome.
    const clearsThreshold = Boolean(method.free_threshold && subtotal >= method.free_threshold);
    const welcomeApplies =
      !clearsThreshold &&
      rate > 0 &&
      Boolean(context.isFirstOrder) &&
      (await this.isFirstOrderFreeDeliveryEnabled());

    const isFree = rate === 0 || clearsThreshold || welcomeApplies;
    const freeReason: FreeShippingReason = clearsThreshold
      ? "threshold"
      : welcomeApplies
        ? "first_order"
        : rate === 0
          ? "no_charge"
          : null;

    return {
      selectedMethod: method,
      shippingAmount: isFree ? 0 : rate,
      isFree,
      freeReason,
      availableMethods: methods,
    };
  }
}
