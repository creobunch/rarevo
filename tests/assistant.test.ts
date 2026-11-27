import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RepositoryFactory } from "../src/repositories/repository.factory";
import { assistantRequestSchema, assistantTools } from "../src/services/assistant.service";
import type { Product } from "../src/types/database";

const product = (id: string, over: Partial<Product>): Product =>
  ({
    id,
    name: id,
    slug: id,
    description: "",
    short_description: "",
    sku: id,
    price: 100,
    currency: "AED",
    stock_quantity: 5,
    low_stock_threshold: 1,
    status: "active",
    featured: false,
    tags: [],
    created_at: "",
    updated_at: "",
    ...over,
  }) as Product;

describe("assistant catalog search", () => {
  beforeEach(() => {
    const items = [
      product("vanilla-oud", { price: 120, metadata: { fragrance: { families: ["Oriental"], accords: ["vanilla", "oud"], base: ["Vanilla"] } } }),
      product("citrus-day", { price: 80, metadata: { fragrance: { families: ["Citrus"], accords: ["citrus", "fresh"] } } }),
      product("sold-out-vanilla", { stock_quantity: 0, metadata: { fragrance: { families: ["Oriental"], accords: ["vanilla"] } } }),
    ];
    RepositoryFactory.setOverride("ProductRepository", {
      findAll: async () => ({ items, total: items.length, page: 1, limit: 1000, totalPages: 1 }),
    } as never);
  });
  afterEach(() => RepositoryFactory.clearOverrides());

  const search = (input: Record<string, unknown>) =>
    assistantTools().find((t) => t.name === "search_products")!.run(input) as Promise<{ products: { url: string }[] }>;

  it("matches notes and accords, in stock only by default", async () => {
    const { products } = await search({ query: "vanilla" });
    expect(products.map((p) => p.url)).toEqual(["/products/vanilla-oud"]);
  });

  it("applies family and price filters", async () => {
    expect((await search({ families: ["citrus"] })).products.map((p) => p.url)).toEqual(["/products/citrus-day"]);
    expect((await search({ max_price: 90 })).products.map((p) => p.url)).toEqual(["/products/citrus-day"]);
  });

  it("rejects a chat that does not end with the shopper", () => {
    expect(assistantRequestSchema.safeParse({ messages: [{ role: "assistant", text: "hi" }] }).success).toBe(false);
    expect(assistantRequestSchema.safeParse({ messages: [{ role: "user", text: "hi" }] }).success).toBe(true);
  });
});
