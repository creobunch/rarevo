import { describe, expect, it } from "vitest";
import {
  adjustPrice,
  endOffer,
  offerPrice,
  priceEditProblem,
  setPrice,
  snapshot,
  startOffer,
} from "../src/lib/commerce/pricing-tools";
import { effectivePrice } from "../src/lib/commerce/selling-rules";
import type { Product } from "../src/types/database";

const product = (overrides: Partial<Product> = {}): Product =>
  ({
    id: "p1",
    name: "Apricot Dots Dress",
    price: 59,
    compare_at_price: null,
    sale_price: null,
    sale_starts_at: null,
    sale_ends_at: null,
    status: "active",
    stock_quantity: 10,
    variants: [
      { id: "v1", product_id: "p1", sku: "A-2-3Y", price: 59, compare_at_price: null, sale_price: null, stock: 5, attributes: { Size: "2-3Y" } },
      { id: "v2", product_id: "p1", sku: "A-7-8Y", price: 69, compare_at_price: 79, sale_price: null, stock: 5, attributes: { Size: "7-8Y" } },
    ],
    ...overrides,
  }) as unknown as Product;

describe("offerPrice", () => {
  it("rounds down to .95 so the shopper gets at least the stated discount", () => {
    expect(offerPrice(59, 10)).toBe(52.95);
    expect(offerPrice(100, 20)).toBe(79.95);
    expect(1 - offerPrice(59, 10) / 59).toBeGreaterThanOrEqual(0.1);
  });

  it("is always below the regular price", () => {
    expect(offerPrice(1, 1)).toBeLessThan(1);
    expect(offerPrice(20, 1)).toBeLessThan(20);
  });
});

describe("setPrice", () => {
  it("moves every size with the product, keeping a dearer size's premium", () => {
    const w = setPrice(product(), { price: 49 });
    expect(w.price).toBe(49);
    expect(w.variants[0].price).toBe(49);
    expect(w.variants[1].price).toBeCloseTo(69 * (49 / 59), 2);
  });

  it("sets the was price on the product and clears the sizes' own copies", () => {
    const w = setPrice(product(), { compare_at_price: 75 });
    expect(w.compare_at_price).toBe(75);
    expect(w.variants.every((v) => v.compare_at_price === null)).toBe(true);
    expect(w.price).toBe(59);
  });

  it("keeps a running offer at the same percentage on the new price", () => {
    const onOffer = product({ sale_price: 52.95, variants: [] });
    const w = setPrice(onOffer, { price: 100 });
    expect(w.sale_price).toBe(offerPrice(100, 10));
  });

  it("does not touch the offer dates", () => {
    expect(setPrice(product(), { price: 50 }).sale_window).toBeUndefined();
  });
});

describe("adjustPrice", () => {
  it("lowers by a percentage, sizes included", () => {
    const w = adjustPrice(product(), -10);
    expect(w.price).toBe(53.1);
    expect(w.variants[0].price).toBe(53.1);
  });
});

describe("offers", () => {
  const window = { starts_at: "2026-12-01T00:00:00.000Z", ends_at: "2027-01-01T00:00:00.000Z" };

  it("marks every size down from its own price and leaves the regular price alone", () => {
    const w = startOffer(product(), 10, window);
    expect(w.price).toBe(59);
    expect(w.sale_price).toBe(52.95);
    expect(w.variants.map((v) => v.sale_price)).toEqual([52.95, offerPrice(69, 10)]);
    expect(w.sale_window).toEqual(window);
  });

  it("reaches the price the cart charges for a size", () => {
    const p = product();
    const w = startOffer(p, 10, window);
    const after = { ...p, sale_price: w.sale_price, sale_starts_at: window.starts_at, sale_ends_at: window.ends_at };
    const variant = { ...p.variants![0], sale_price: w.variants[0].sale_price };
    const priced = effectivePrice(after, variant, new Date("2026-12-10T00:00:00Z"));
    expect(priced.price).toBe(52.95);
    expect(priced.compareAtPrice).toBe(59);
  });

  it("ending an offer clears every sale price and the dates", () => {
    const w = endOffer(product({ sale_price: 52.95 }));
    expect(w.sale_price).toBeNull();
    expect(w.variants.every((v) => v.sale_price === null)).toBe(true);
    expect(w.sale_window).toEqual({ starts_at: null, ends_at: null });
  });

  it("a snapshot writes the product back exactly as it was", () => {
    const p = product({ sale_price: 52.95, sale_starts_at: window.starts_at, sale_ends_at: window.ends_at });
    const s = snapshot(p);
    expect(s.price).toBe(59);
    expect(s.sale_price).toBe(52.95);
    expect(s.sale_window).toEqual(window);
    expect(s.variants[1].compare_at_price).toBe(79);
  });
});

describe("priceEditProblem", () => {
  it("accepts a price with no was price", () => expect(priceEditProblem(59, null)).toBeNull());
  it("refuses a zero price", () => expect(priceEditProblem(0, null)).toMatch(/above 0/));
  it("refuses a was price that is not higher", () => expect(priceEditProblem(59, 59)).toMatch(/higher/));
});

describe("PRICE_ROUNDING_STEP", () => {
  it("rounds offers down, and adjustments to the nearest step", () => {
    process.env.PRICE_ROUNDING_STEP = "100";
    try {
      expect(offerPrice(148000, 15)).toBe(125800);
      expect(offerPrice(14800, 7)).toBe(13700);
      // Below the step it falls back to the .95 rule: never zero, never the full price.
      expect(offerPrice(100, 1)).toBeLessThan(100);
      expect(offerPrice(100, 1)).toBeGreaterThan(0);
    } finally {
      delete process.env.PRICE_ROUNDING_STEP;
    }
  });
});
