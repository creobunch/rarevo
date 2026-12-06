import { RepositoryFactory } from "@/repositories/repository.factory";
import {
  adjustPrice,
  endOffer,
  priceEditProblem,
  setPrice,
  snapshot,
  startOffer,
  type PriceWrite,
} from "@/lib/commerce/pricing-tools";
import type { Product } from "@/types/database";

/** A store has tens of products, not thousands; this only stops a runaway request. */
const MAX_PRODUCTS = 1000;

export class PricingValidationError extends Error {}

/** How many products changed, and how they were before, for undo. */
export interface PricingResult {
  affected: number;
  before: PriceWrite[];
}

export interface PriceEdit {
  id: string;
  price: number;
  compare_at_price: number | null;
}

/**
 * Admin pricing: edit prices and "was" prices, and run store-wide offers.
 * The maths lives in lib/commerce/pricing-tools; this loads the products,
 * applies it, and writes the result in one go.
 */
export class PricingService {
  private static async load(ids: string[]): Promise<Product[]> {
    const unique = Array.from(new Set(ids.filter((id) => typeof id === "string" && id)));
    if (unique.length === 0) throw new PricingValidationError("Choose at least one product.");
    if (unique.length > MAX_PRODUCTS) {
      throw new PricingValidationError(`Change at most ${MAX_PRODUCTS} products at a time.`);
    }
    const repo = RepositoryFactory.getProductRepository();
    const products = await Promise.all(unique.map((id) => repo.findById(id)));
    return products.filter((p): p is Product => p != null);
  }

  private static async write(products: Product[], writes: PriceWrite[]): Promise<PricingResult> {
    const affected = await RepositoryFactory.getProductRepository().writePrices(writes);
    return { affected, before: products.map(snapshot) };
  }

  /** Put prices back exactly as a snapshot recorded them (Change History undo). */
  static async restore(before: PriceWrite[]): Promise<number> {
    return await RepositoryFactory.getProductRepository().writePrices(before);
  }

  /** Save prices and "was" prices typed into the price table. */
  static async updatePrices(edits: PriceEdit[]): Promise<PricingResult> {
    for (const edit of edits) {
      const problem = priceEditProblem(Number(edit.price), edit.compare_at_price);
      if (problem) throw new PricingValidationError(problem);
    }
    const byId = new Map(edits.map((edit) => [edit.id, edit]));
    const products = await this.load(edits.map((edit) => edit.id));
    return await this.write(
      products,
      products.map((product) => {
        const edit = byId.get(product.id)!;
        return setPrice(product, { price: Number(edit.price), compare_at_price: edit.compare_at_price });
      })
    );
  }

  /** Raise or lower prices by a percentage, sizes included. */
  static async adjustPrices(ids: string[], percent: number): Promise<PricingResult> {
    if (!Number.isFinite(percent) || percent <= -100 || percent > 1000 || percent === 0) {
      throw new PricingValidationError("A price change must be between -99% and +1000%.");
    }
    const products = await this.load(ids);
    return await this.write(products, products.map((product) => adjustPrice(product, percent)));
  }

  /** Start an offer: `percent` off, from `startsAt` (null = now) until `endsAt` (null = until ended). */
  static async startOffer(
    ids: string[],
    percent: number,
    startsAt: string | null,
    endsAt: string | null
  ): Promise<PricingResult> {
    if (!Number.isFinite(percent) || percent < 1 || percent > 90) {
      throw new PricingValidationError("The offer must be between 1% and 90% off.");
    }
    const start = startsAt ? new Date(startsAt) : null;
    const end = endsAt ? new Date(endsAt) : null;
    if ((start && Number.isNaN(start.getTime())) || (end && Number.isNaN(end.getTime()))) {
      throw new PricingValidationError("One of the dates could not be read.");
    }
    if (end && end <= (start ?? new Date())) {
      throw new PricingValidationError("The end date must be after the start date.");
    }
    const window = { starts_at: start?.toISOString() ?? null, ends_at: end?.toISOString() ?? null };
    const products = await this.load(ids);
    return await this.write(products, products.map((product) => startOffer(product, percent, window)));
  }

  /** End the offer on these products now. */
  static async endOffer(ids: string[]): Promise<PricingResult> {
    const products = await this.load(ids);
    return await this.write(products, products.map(endOffer));
  }
}
