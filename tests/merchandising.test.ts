import { describe, expect, it, vi } from "vitest";
import {
  estimateDeliveryWindow,
  formatDeliveryWindow,
  freeShippingProgress,
  parseTransitDays,
  priceBreakdown,
  salesProof,
  stockSignal,
  cheapestFreeShippingThreshold,
} from "../src/lib/commerce/merchandising";

describe("priceBreakdown", () => {
  it("reports no discount when there is no list price", () => {
    const result = priceBreakdown(100);
    expect(result.hasDiscount).toBe(false);
    expect(result.discountPercent).toBe(0);
    expect(result.savings).toBe(0);
  });

  it("reports no discount when the list price is not higher", () => {
    // Bad data, not a markup: a compare-at below the selling price would
    // otherwise render as a negative saving.
    expect(priceBreakdown(100, 80).hasDiscount).toBe(false);
    expect(priceBreakdown(100, 100).hasDiscount).toBe(false);
  });

  it("computes the saving and percentage", () => {
    const result = priceBreakdown(75, 100);
    expect(result.hasDiscount).toBe(true);
    expect(result.discountPercent).toBe(25);
    expect(result.savings).toBe(25);
  });

  it("rounds the percentage down so it is never overstated", () => {
    // 49.6% must not advertise itself as "50% off" — that is a price claim.
    expect(priceBreakdown(50.4, 100).discountPercent).toBe(49);
  });
});

describe("stockSignal", () => {
  it("says nothing when stock is comfortable", () => {
    expect(stockSignal({ stock_quantity: 50, low_stock_threshold: 5 })).toBeNull();
  });

  it("says nothing when out of stock — that is the buy box's job", () => {
    expect(stockSignal({ stock_quantity: 0, low_stock_threshold: 5 })).toBeNull();
  });

  it("uses the merchant's own threshold rather than a fixed number", () => {
    // A store selling one-off pieces and one selling socks need different
    // definitions of "nearly gone".
    expect(stockSignal({ stock_quantity: 15, low_stock_threshold: 20 })?.tone).toBe("warning");
    expect(stockSignal({ stock_quantity: 15, low_stock_threshold: 5 })).toBeNull();
  });

  it("escalates to urgent for the last few", () => {
    expect(stockSignal({ stock_quantity: 1, low_stock_threshold: 5 })).toEqual({
      tone: "danger",
      message: "Last one left",
    });
    expect(stockSignal({ stock_quantity: 3, low_stock_threshold: 5 })?.tone).toBe("danger");
  });
});

describe("salesProof", () => {
  const base = { product_id: "p1", review_count: 0, average_rating: 0 };

  it("says nothing without stats", () => {
    expect(salesProof(null)).toBeNull();
  });

  it("stays quiet when the numbers would undersell the product", () => {
    // "3 sold" reads worse than no badge at all.
    expect(salesProof({ ...base, units_sold: 3, units_sold_30d: 3 })).toBeNull();
  });

  it("prefers recent momentum over lifetime totals", () => {
    const proof = salesProof({ ...base, units_sold: 900, units_sold_30d: 40 });
    expect(proof).toContain("30 days");
  });

  it("falls back to lifetime sales when recent volume is low", () => {
    const proof = salesProof({ ...base, units_sold: 300, units_sold_30d: 2 });
    expect(proof).toBe("300+ sold");
  });
});

describe("freeShippingProgress", () => {
  it("is absent when the merchant offers no threshold", () => {
    expect(freeShippingProgress(100, null)).toBeNull();
    expect(freeShippingProgress(100, 0)).toBeNull();
  });

  it("reports the exact shortfall", () => {
    const progress = freeShippingProgress(157.5, 200)!;
    expect(progress.qualifies).toBe(false);
    expect(progress.remaining).toBeCloseTo(42.5);
    expect(progress.percent).toBe(79);
  });

  it("qualifies at exactly the threshold", () => {
    const progress = freeShippingProgress(200, 200)!;
    expect(progress.qualifies).toBe(true);
    expect(progress.remaining).toBe(0);
    expect(progress.percent).toBe(100);
  });

  it("never reports more than 100 percent", () => {
    expect(freeShippingProgress(1000, 200)!.percent).toBe(100);
  });
});

describe("parseTransitDays", () => {
  it("reads a range", () => {
    expect(parseTransitDays("3-5 Business Days")).toEqual([3, 5]);
  });

  it("reads a single duration", () => {
    expect(parseTransitDays("2 days")).toEqual([2, 2]);
  });

  it("recognises next-day wording", () => {
    expect(parseTransitDays("Next day delivery")).toEqual([1, 1]);
    expect(parseTransitDays("Same-day")).toEqual([1, 1]);
  });

  it("falls back sensibly on unparseable or missing input", () => {
    expect(parseTransitDays(undefined)).toEqual([3, 5]);
    expect(parseTransitDays("soon-ish")).toEqual([3, 5]);
  });
});

describe("estimateDeliveryWindow", () => {
  it("skips non-working days", () => {
    // Friday 2026-01-02, before cutoff. One handling day lands on Monday the
    // 5th; two transit days land on Wednesday the 7th.
    const friday = new Date("2026-01-02T09:00:00Z");
    const window = estimateDeliveryWindow(2, 2, { from: friday, nonWorkingDays: [0, 6], timeZone: "UTC" });

    expect(window.earliest.getUTCDay()).not.toBe(0);
    expect(window.earliest.getUTCDay()).not.toBe(6);
    expect(window.isSingleDay).toBe(true);
  });

  it("pushes past the cutoff to the next day", () => {
    const morning = new Date("2026-01-05T09:00:00Z");
    const evening = new Date("2026-01-05T18:00:00Z");

    const early = estimateDeliveryWindow(2, 3, { from: morning, cutoffHour: 14, timeZone: "UTC" });
    const late = estimateDeliveryWindow(2, 3, { from: evening, cutoffHour: 14, timeZone: "UTC" });

    expect(late.earliest.getTime()).toBeGreaterThan(early.earliest.getTime());
  });

  it("honours a non-Saturday/Sunday working week", () => {
    // A Sunday-to-Thursday week: Friday and Saturday are the weekend.
    const window = estimateDeliveryWindow(1, 1, {
      from: new Date("2026-01-08T09:00:00Z"),
      nonWorkingDays: [5, 6],
      timeZone: "UTC",
    });
    expect([5, 6]).not.toContain(window.earliest.getUTCDay());
  });

  it("terminates even if every day is configured as non-working", () => {
    // Guards against an infinite loop from a bad settings value.
    const window = estimateDeliveryWindow(2, 3, {
      from: new Date("2026-01-05T09:00:00Z"),
      nonWorkingDays: [0, 1, 2, 3, 4, 5, 6],
    });
    expect(window.earliest).toBeInstanceOf(Date);
  });

  it("never produces a latest date before the earliest", () => {
    // A misconfigured "5-2 days" must not render as a backwards range.
    const window = estimateDeliveryWindow(5, 2, { from: new Date("2026-01-05T09:00:00Z") });
    expect(window.latest.getTime()).toBeGreaterThanOrEqual(window.earliest.getTime());
  });

  // Asia/Dubai is UTC+4 with no DST, so each instant below reads differently
  // in UTC (a typical server) and in the store's zone (the shopper's browser).
  it("applies the cutoff in the store's zone, not UTC", () => {
    // Monday 11:00 UTC is 15:00 in Dubai: before a 14:00 cutoff in UTC, after it in Dubai.
    const from = new Date("2026-01-05T11:00:00Z");

    const utc = estimateDeliveryWindow(1, 1, { from, cutoffHour: 14, timeZone: "UTC" });
    const dubai = estimateDeliveryWindow(1, 1, { from, cutoffHour: 14, timeZone: "Asia/Dubai" });

    // UTC picks Monday, dispatches Tuesday, delivers Wednesday 7th (noon UTC).
    expect(utc.earliest.toISOString()).toBe("2026-01-07T12:00:00.000Z");
    // Dubai picks Tuesday, dispatches Wednesday, delivers Thursday 8th (noon Dubai).
    expect(dubai.earliest.toISOString()).toBe("2026-01-08T08:00:00.000Z");
  });

  it("reads the calendar day in the store's zone across midnight", () => {
    // Monday 21:00 UTC is already Tuesday 01:00 in Dubai. A 23:00 cutoff keeps
    // both sides before it, so only the date differs.
    const from = new Date("2026-01-05T21:00:00Z");

    const utc = estimateDeliveryWindow(1, 1, { from, cutoffHour: 23, timeZone: "UTC" });
    const dubai = estimateDeliveryWindow(1, 1, { from, cutoffHour: 23, timeZone: "Asia/Dubai" });

    expect(utc.earliest.toISOString()).toBe("2026-01-07T12:00:00.000Z");
    expect(dubai.earliest.toISOString()).toBe("2026-01-08T08:00:00.000Z");
  });

  it("keeps a half-hour store offset on the right day", () => {
    // Asia/Kolkata is UTC+5:30. Noon there on Wednesday 7th is 06:30 UTC.
    const window = estimateDeliveryWindow(1, 1, {
      from: new Date("2026-01-05T03:00:00Z"),
      cutoffHour: 14,
      timeZone: "Asia/Kolkata",
    });
    expect(window.earliest.toISOString()).toBe("2026-01-07T06:30:00.000Z");
  });
});

describe("formatDeliveryWindow", () => {
  it("collapses a single-day window to one date", () => {
    const window = estimateDeliveryWindow(2, 2, { from: new Date("2026-01-05T09:00:00") });
    expect(formatDeliveryWindow(window, "en-GB")).not.toContain("–");
  });

  it("renders a range as two dates", () => {
    const window = estimateDeliveryWindow(2, 5, { from: new Date("2026-01-05T09:00:00") });
    expect(formatDeliveryWindow(window, "en-GB")).toContain("–");
  });

  // Server and browser ICU disagree on the locale pattern, so the output must
  // not depend on it or the product page fails to hydrate.
  // Noon UTC, as estimateDeliveryWindow produces for a UTC store, so the
  // days read the same in the default zone.
  const octWindow = {
    earliest: new Date(Date.UTC(2026, 9, 8, 12)),
    latest: new Date(Date.UTC(2026, 9, 12, 12)),
    isSingleDay: false,
  };

  it("uses a fixed pattern whatever the locale's own ordering", () => {
    expect(formatDeliveryWindow(octWindow, "en-GB")).toBe("Thu 8 Oct – Mon 12 Oct");
    expect(formatDeliveryWindow(octWindow, "en-US")).toBe("Thu 8 Oct – Mon 12 Oct");
    expect(formatDeliveryWindow(octWindow, "en-AE")).toBe("Thu 8 Oct – Mon 12 Oct");
  });

  it("defaults to NEXT_PUBLIC_LOCALE", () => {
    vi.stubEnv("NEXT_PUBLIC_LOCALE", "fr-FR");
    try {
      expect(formatDeliveryWindow(octWindow)).toBe(formatDeliveryWindow(octWindow, "fr-FR"));
      expect(formatDeliveryWindow(octWindow)).not.toContain("Thu");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("formats in the store's zone, not the runtime's", () => {
    // Noon in Dubai on Thursday 8th is 08:00 UTC, which is still Wednesday
    // evening in Honolulu: the zone passed decides the day shown.
    const window = estimateDeliveryWindow(1, 1, {
      from: new Date("2026-01-05T11:00:00Z"),
      cutoffHour: 14,
      timeZone: "Asia/Dubai",
    });

    expect(formatDeliveryWindow(window, "en-GB", "Asia/Dubai")).toMatch(/Thu.*8.*Jan/);
    expect(formatDeliveryWindow(window, "en-GB", "Pacific/Honolulu")).toMatch(/Wed.*7.*Jan/);
  });
});

describe("cheapestFreeShippingThreshold", () => {
  it("returns the lowest basket that unlocks free delivery", () => {
    expect(
      cheapestFreeShippingThreshold([
        { free_threshold: 500 },
        { free_threshold: 200 },
        { free_threshold: 1000 },
      ])
    ).toBe(200);
  });

  it("promises nothing when no method offers free delivery", () => {
    // The store this guards against is one with no shipping configured: a
    // hardcoded figure here told every shopper they were AED 121 from free
    // delivery that the checkout had never agreed to.
    expect(cheapestFreeShippingThreshold([{ free_threshold: null }])).toBe(null);
    expect(cheapestFreeShippingThreshold([{}])).toBe(null);
    expect(cheapestFreeShippingThreshold([])).toBe(null);
    expect(cheapestFreeShippingThreshold(undefined)).toBe(null);
  });

  it("ignores a zero or negative threshold rather than treating it as free", () => {
    expect(cheapestFreeShippingThreshold([{ free_threshold: 0 }, { free_threshold: 150 }])).toBe(150);
    expect(cheapestFreeShippingThreshold([{ free_threshold: -5 }])).toBe(null);
  });
});
