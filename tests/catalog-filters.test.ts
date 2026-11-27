import { describe, it, expect } from "vitest";
import {
  catalogQueryString,
  hasNarrowingFilters,
  parseCatalogQuery,
  parsePriceKey,
  priceKey,
  toggle,
  toProductFilters,
} from "../src/lib/catalog/filters";

describe("catalog filter URLs", () => {
  it("reads repeated parameters as lists and drops duplicates and blanks", () => {
    const query = parseCatalogQuery({
      brand: ["Lattafa", "Armaf", "Lattafa", " "],
      category: "men",
      price: ["-100", "180-"],
      inStock: "true",
      page: "3",
    });
    expect(query).toMatchObject({
      brands: ["Lattafa", "Armaf"],
      categories: ["men"],
      prices: ["-100", "180-"],
      inStock: true,
      page: 3,
    });
  });

  it("keeps single-value links working, including the old minPrice/maxPrice form", () => {
    const query = parseCatalogQuery({ brand: "Afnan", maxPrice: "100" });
    expect(query.brands).toEqual(["Afnan"]);
    expect(query.prices).toEqual(["-100"]);
  });

  it("ignores malformed or inverted price bands", () => {
    expect(parseCatalogQuery({ price: ["abc", "-", "200-100", "1e9-"] }).prices).toEqual([]);
    expect(parsePriceKey("100-180")).toEqual({ min: 100, max: 180 });
    expect(parsePriceKey("180-")).toEqual({ min: 180, max: undefined });
  });

  it("round-trips through the query string", () => {
    const query = parseCatalogQuery({ brand: ["A", "B"], price: ["-100"], category: ["men", "women"], sort: "newest" });
    expect(parseCatalogQuery(Object.fromEntries(groupParams(catalogQueryString(query))))).toEqual(query);
    expect(catalogQueryString(query, { includeCategories: false })).not.toContain("category");
  });

  it("carries concern filters, whose names hold ampersands, through the URL", () => {
    const query = parseCatalogQuery({ concern: ["Acne & Blemishes", "Oil & Pores"] });
    expect(query.concerns).toEqual(["Acne & Blemishes", "Oil & Pores"]);
    expect(parseCatalogQuery(Object.fromEntries(groupParams(catalogQueryString(query))))).toEqual(query);
    expect(hasNarrowingFilters(query)).toBe(true);
    expect(toProductFilters(query).concerns).toEqual(["Acne & Blemishes", "Oil & Pores"]);
  });

  it("builds band keys and toggles list entries", () => {
    expect(priceKey({ max: 100 })).toBe("-100");
    expect(priceKey({ min: 100, max: 180 })).toBe("100-180");
    expect(toggle(["a", "b"], "a")).toEqual(["b"]);
    expect(toggle(["a"], "b")).toEqual(["a", "b"]);
  });
});

/** URLSearchParams as Next hands searchParams over: repeated keys become arrays. */
function groupParams(query: string) {
  const grouped = new Map<string, string | string[]>();
  for (const [key, value] of new URLSearchParams(query)) {
    const existing = grouped.get(key);
    grouped.set(key, existing === undefined ? value : [...[existing].flat(), value]);
  }
  return grouped;
}
