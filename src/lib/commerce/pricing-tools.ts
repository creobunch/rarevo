/**
 * Price maths for the admin "Offers & Prices" page.
 *
 * Pure functions: they take a product as it is and say what it should become.
 * The service reads, calls these, and hands the result to the repository to
 * write, so the MySQL and Supabase stores cannot disagree about the maths.
 *
 * Two rules matter more than the arithmetic:
 *
 * 1. Sizes carry their own price, and the cart charges the size's price, not
 *    the product's. A price change that only touches `products.price` does
 *    not reach the till. Every change here moves the variants with it.
 *
 * 2. An offer never overwrites the regular price. It writes `sale_price` with
 *    a window, so the regular price is still there to strike through, and
 *    ending the offer is "clear sale_price", not "multiply back up".
 */

import type { Product, ProductVariant } from "@/types/database";

const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * The offer price for `percent` off `price`, rounded down to .95 so it reads
 * as a considered price (AED 52.95, not 53.1). Rounding down means the shopper
 * always gets at least the advertised discount.
 */
export function offerPrice(price: number, percent: number): number {
  const raw = Number(price) * (1 - percent / 100);
  // Stores priced in round amounts (PRICE_ROUNDING_STEP=100 gives ₹1,25,800,
  // not ₹1,25,799.95) round the offer down to that step instead.
  const step = priceRoundingStep();
  if (step) {
    const stepped = Math.floor(raw / step) * step;
    // A price smaller than the step falls through to the rounding below, so
    // an offer is never zero or at the full price.
    if (stepped > 0 && stepped < Number(price)) return round2(stepped);
  }
  const rounded = Math.max(0.95, Math.floor(raw) - 0.05);
  // Never at or above the regular price, whatever the rounding did; the
  // database refuses a sale price that is not below the price.
  return round2(Math.min(rounded, Number(price) - 0.05));
}

/** What one product's pricing columns become, variants included. */
export interface PriceWrite {
  id: string;
  price: number;
  compare_at_price: number | null;
  sale_price: number | null;
  /** Only set when the offer window itself changes. */
  sale_window?: { starts_at: string | null; ends_at: string | null };
  variants: Array<{
    id: string;
    price: number;
    compare_at_price: number | null;
    sale_price: number | null;
  }>;
}

/** The product as it stands, as a write that changes nothing. */
function unchanged(product: Product): PriceWrite {
  return {
    id: product.id,
    price: Number(product.price),
    compare_at_price: product.compare_at_price != null ? Number(product.compare_at_price) : null,
    sale_price: product.sale_price != null ? Number(product.sale_price) : null,
    variants: (product.variants || []).map((v: ProductVariant) => ({
      id: v.id,
      price: Number(v.price),
      compare_at_price: v.compare_at_price != null ? Number(v.compare_at_price) : null,
      sale_price: v.sale_price != null ? Number(v.sale_price) : null,
    })),
  };
}

/**
 * The percentage of a running offer, read back from its prices. Used to keep
 * an offer at the same percentage when the price under it changes.
 */
function runningOfferPercent(price: number, salePrice: number | null): number | null {
  if (salePrice == null || price <= 0) return null;
  return Math.max(1, Math.min(90, Math.round((1 - salePrice / price) * 100)));
}

/**
 * Set a product's price and/or "was" price.
 *
 * - Each size moves by the same ratio as the product, so a size priced the
 *   same as the product lands on exactly the new price, and a dearer size
 *   keeps its premium.
 * - The "was" price lives on the product; sizes inherit it, so their own copy
 *   is cleared rather than left to disagree.
 * - A running offer stays at its percentage on the new price.
 */
export function setPrice(
  product: Product,
  next: { price?: number; compare_at_price?: number | null }
): PriceWrite {
  const write = unchanged(product);
  const oldPrice = write.price;

  if (next.price !== undefined) {
    const newPrice = round2(next.price);
    const ratio = oldPrice > 0 ? newPrice / oldPrice : 1;
    const percent = runningOfferPercent(oldPrice, write.sale_price);

    write.price = newPrice;
    write.sale_price = percent != null ? offerPrice(newPrice, percent) : null;

    write.variants = write.variants.map((v) => {
      const price = v.price === oldPrice || oldPrice <= 0 ? newPrice : round2(v.price * ratio);
      const variantPercent = runningOfferPercent(v.price, v.sale_price);
      return {
        ...v,
        price,
        sale_price: variantPercent != null ? offerPrice(price, variantPercent) : null,
      };
    });
  }

  if (next.compare_at_price !== undefined) {
    write.compare_at_price = next.compare_at_price == null ? null : round2(next.compare_at_price);
    write.variants = write.variants.map((v) => ({ ...v, compare_at_price: null }));
  }

  return write;
}

/**
 * The step whole prices are rounded to, from PRICE_ROUNDING_STEP (e.g. 1 or
 * 100), or null to keep the .95 "considered price" rounding.
 */
export function priceRoundingStep(): number | null {
  const step = Number(process.env.PRICE_ROUNDING_STEP || "");
  return Number.isFinite(step) && step > 0 ? step : null;
}

/** Raise or lower a product's price by a percentage (e.g. -10 or +5). */
export function adjustPrice(product: Product, percent: number): PriceWrite {
  const raw = Number(product.price) * (1 + percent / 100);
  const step = priceRoundingStep();
  return setPrice(product, { price: step ? Math.max(step, Math.round(raw / step) * step) : raw });
}

/** Start an offer of `percent` off, for the window given (null = open). */
export function startOffer(
  product: Product,
  percent: number,
  window: { starts_at: string | null; ends_at: string | null }
): PriceWrite {
  const write = unchanged(product);
  write.sale_price = offerPrice(write.price, percent);
  write.sale_window = window;
  // Each size is marked down from its own price, so a dearer size is not
  // sold at the product's offer price by accident.
  write.variants = write.variants.map((v) => ({ ...v, sale_price: offerPrice(v.price, percent) }));
  return write;
}

/**
 * The product's pricing exactly as it is now, offer dates included, so a
 * change can be undone by writing this back.
 */
export function snapshot(product: Product): PriceWrite {
  return {
    ...unchanged(product),
    sale_window: { starts_at: product.sale_starts_at ?? null, ends_at: product.sale_ends_at ?? null },
  };
}

/** End any offer: regular prices show again at once. */
export function endOffer(product: Product): PriceWrite {
  const write = unchanged(product);
  write.sale_price = null;
  write.sale_window = { starts_at: null, ends_at: null };
  write.variants = write.variants.map((v) => ({ ...v, sale_price: null }));
  return write;
}

/** Why a price edit cannot be saved, or null when it can. */
export function priceEditProblem(price: number, compareAt: number | null): string | null {
  if (!Number.isFinite(price) || price <= 0) return "Enter a price above 0.";
  if (compareAt != null) {
    if (!Number.isFinite(compareAt) || compareAt <= 0) return "Enter a valid \"was\" price, or leave it empty.";
    if (compareAt <= price) return "The \"was\" price must be higher than the price.";
  }
  return null;
}
