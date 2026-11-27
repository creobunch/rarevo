import { describe, it, expect, afterEach } from "vitest";
import { ProductService } from "../src/services/product.service";
import { RepositoryFactory } from "../src/repositories/repository.factory";

/** A catalog read that returns these brands, one product each. */
function stubCatalog(brands: (string | null)[], categoryIds: (string | null)[] = []) {
  RepositoryFactory.setOverride("ProductRepository", {
    findAll: async () => ({
      items: brands.map((brand, index) => ({ id: String(index), brand, category_id: categoryIds[index] ?? null })),
      total: brands.length,
      page: 1,
      limit: 1000,
      totalPages: 1,
    }),
  });
}

describe("ProductService.getBrands", () => {
  afterEach(() => RepositoryFactory.clearOverrides());

  it("counts products per brand, most-stocked first, ties alphabetical", async () => {
    stubCatalog(["Rasasi", "Lattafa", "Armaf", "Lattafa", "Rasasi", "Lattafa"]);

    expect(await ProductService.getBrands()).toEqual([
      { name: "Lattafa", count: 3, categoryIds: [] },
      { name: "Rasasi", count: 2, categoryIds: [] },
      { name: "Armaf", count: 1, categoryIds: [] },
    ]);
  });

  it("leaves out unbranded products and trims stray whitespace", async () => {
    stubCatalog([null, "", "  ", " Afnan ", "Afnan"]);

    expect(await ProductService.getBrands()).toEqual([{ name: "Afnan", count: 2, categoryIds: [] }]);
  });

  it("lists each category a brand is stocked in, once", async () => {
    stubCatalog(["Armaf", "Armaf", "Armaf", "Afnan"], ["men", "women", "men", null]);

    expect(await ProductService.getBrands()).toEqual([
      { name: "Armaf", count: 3, categoryIds: ["men", "women"] },
      { name: "Afnan", count: 1, categoryIds: [] },
    ]);
  });
});
