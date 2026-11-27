import { describe, it, expect } from "vitest";
import { buildCategoryTree, flattenCategoryTree, withDescendantIds } from "../src/lib/catalog/categories";
import type { Category } from "../src/types/database";

const cat = (id: string, parent_id: string | null = null): Category =>
  ({ id, name: id, slug: id, parent_id, display_order: 0, is_active: true, created_at: "", updated_at: "" }) as Category;

describe("category tree", () => {
  it("nests to any depth and flattens parents first with their depth", () => {
    const tree = buildCategoryTree([cat("cosmetics"), cat("skincare", "cosmetics"), cat("serums", "skincare"), cat("perfumes")]);
    expect(tree.map((c) => c.id)).toEqual(["cosmetics", "perfumes"]);
    expect(flattenCategoryTree(tree).map((c) => `${c.id}:${c.depth}`)).toEqual([
      "cosmetics:0",
      "skincare:1",
      "serums:2",
      "perfumes:0",
    ]);
  });

  it("keeps a category whose parent is missing as a root", () => {
    expect(buildCategoryTree([cat("men", "inactive-parent")]).map((c) => c.id)).toEqual(["men"]);
  });

  it("collects every descendant id", () => {
    const flat = [cat("cosmetics"), cat("skincare", "cosmetics"), cat("serums", "skincare"), cat("perfumes")];
    expect(withDescendantIds(["cosmetics"], flat).sort()).toEqual(["cosmetics", "serums", "skincare"]);
    expect(withDescendantIds(["perfumes"], flat)).toEqual(["perfumes"]);
  });
});
