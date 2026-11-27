import { describe, it, expect } from "vitest";
import { catalogFacets, toggleCategory } from "../src/lib/catalog/facets";
import { buildCategoryTree } from "../src/lib/catalog/categories";
import { parseCatalogQuery } from "../src/lib/catalog/filters";
import type { Category, Product } from "../src/types/database";

const cat = (id: string, parent_id: string | null = null): Category =>
  ({ id, name: id, slug: id, parent_id, display_order: 0, is_active: true, created_at: "", updated_at: "" }) as Category;
const tree = () =>
  buildCategoryTree([
    cat("perfumes"),
    cat("men", "perfumes"),
    cat("women", "perfumes"),
    cat("cosmetics"),
    cat("skincare", "cosmetics"),
    cat("serums", "skincare"),
    cat("sets", "skincare"),
    cat("hair", "cosmetics"),
    cat("makeup", "cosmetics"),
  ]);
const product = (category_id: string, brand: string, extra: Partial<Product> = {}): Product =>
  ({ id: `${brand}-${category_id}`, category_id, brand, price: 100, stock_quantity: 5, tags: [], metadata: {}, ...extra }) as Product;
const woody = { metadata: { fragrance: { families: ["Woody"] } } } as Partial<Product>;
const pool = [
  product("men", "Lattafa", woody),
  product("women", "Armaf", woody),
  product("serums", "COSRX", { tags: ["Oil & Pores"] }),
  product("sets", "ANUA", { tags: ["Oil & Pores"] }),
  product("hair", "Mielle"),
];

describe("catalog facets", () => {
  it("lists departments first and keeps department-only filters back until one is chosen", () => {
    const facets = catalogFacets(pool, parseCatalogQuery({}), tree(), ["Oil & Pores"]);
    expect(facets.departments.map((d) => [d.value, d.count, d.categories.length])).toEqual([
      ["perfumes", 2, 0],
      ["cosmetics", 3, 0],
    ]);
    expect(facets.singleDepartment).toBe(false);
  });

  it("opens a chosen department to the categories that hold products, at any depth", () => {
    const facets = catalogFacets(pool, parseCatalogQuery({ category: "cosmetics" }), tree(), ["Oil & Pores"]);
    const cosmetics = facets.departments.find((d) => d.value === "cosmetics")!;
    // Makeup has no products, so it is not offered; Sets sits two levels down.
    expect(cosmetics.categories.map((c) => c.value)).toEqual(["serums", "sets", "hair"]);
    expect(facets.singleDepartment).toBe(true);
    expect(facets.concerns.map((c) => [c.value, c.count])).toEqual([["Oil & Pores", 2]]);
    expect(facets.families).toEqual([]);
  });

  it("only offers categories that still match the other filters", () => {
    const facets = catalogFacets(pool, parseCatalogQuery({ family: "Woody" }), tree());
    expect(facets.departments.map((d) => d.value)).toEqual(["perfumes"]);
    expect(facets.singleDepartment).toBe(true);
  });

  it("counts a filter's options without that filter's own choices", () => {
    const facets = catalogFacets(pool, parseCatalogQuery({ brand: "Lattafa" }), tree());
    expect(facets.brands.find((b) => b.value === "Armaf")?.count).toBe(1);
    expect(facets.brands.find((b) => b.value === "Lattafa")?.active).toBe(true);
  });

  it("narrows to a category instead of adding it beside its department, and falls back when unticked", () => {
    expect(toggleCategory(["cosmetics"], "serums", tree())).toEqual(["serums"]);
    expect(toggleCategory(["serums"], "hair", tree())).toEqual(["serums", "hair"]);
    expect(toggleCategory(["serums"], "serums", tree())).toEqual(["cosmetics"]);
    expect(toggleCategory(["serums", "hair"], "serums", tree())).toEqual(["hair"]);
    expect(toggleCategory(["serums"], "cosmetics", tree())).toEqual(["cosmetics"]);
    expect(toggleCategory(["cosmetics"], "cosmetics", tree())).toEqual([]);
  });
});
