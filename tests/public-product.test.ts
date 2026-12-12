import { describe, it, expect, vi, afterEach } from "vitest";
import { NextRequest } from "next/server";
import type { Product } from "../src/types/database";
import {
  PRIVATE_PRODUCT_FIELDS,
  PRIVATE_VARIANT_FIELDS,
  toPublicProduct,
} from "../src/lib/catalog/public-product";
import { ProductService } from "../src/services/product.service";
import { RecommendationService } from "../src/services/recommendation.service";
import { GET as listProducts } from "../src/app/api/products/route";
import { GET as getProduct } from "../src/app/api/products/[slug]/route";
import { POST as lookupProducts } from "../src/app/api/products/lookup/route";
import { POST as recommend } from "../src/app/api/recommendations/route";

/**
 * The public product endpoints once returned every database column, including
 * the cost price. These tests pin what a shopper (or the mobile app) may see:
 * the storefront's fields stay, internal figures never leave the server.
 */

const COST = 21_000;
const VARIANT_COST = 19_500;

function fullProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: "prod-1",
    name: "Halden Three-Seater",
    slug: "halden-three-seater",
    description: "Solid teak frame.",
    short_description: "Teak three-seater",
    sku: "RR-001",
    price: 54_000,
    compare_at_price: 60_000,
    cost_price: COST,
    currency: "INR",
    stock_quantity: 3,
    low_stock_threshold: 5,
    status: "active",
    featured: true,
    badge_label: null,
    badge_tone: "primary",
    category_id: "cat-1",
    category: null,
    brand: "Rarevo",
    product_type: "Sofa",
    barcode: "8901234567890",
    tags: ["sofa"],
    track_inventory: true,
    inventory_policy: "deny",
    requires_shipping: true,
    min_purchase_quantity: 1,
    max_purchase_quantity: null,
    sale_price: null,
    sale_starts_at: null,
    sale_ends_at: null,
    published_at: null,
    weight_grams: 48_000,
    length_cm: 210,
    width_cm: 92,
    height_cm: 85,
    seo_title: "Halden",
    seo_description: "Halden sofa",
    metadata: { specifications: { Material: "Teak" } },
    images: [
      {
        id: "img-1",
        product_id: "prod-1",
        url: "/media/halden.webp",
        display_order: 0,
        is_primary: true,
        created_at: "2026-12-01T00:00:00Z",
      },
    ],
    variants: [
      {
        id: "var-1",
        product_id: "prod-1",
        sku: "RR-001-OLIVE",
        price: 54_000,
        compare_at_price: null,
        cost_price: VARIANT_COST,
        stock: 2,
        sale_price: null,
        image_url: null,
        barcode: "8901234567891",
        is_active: true,
        position: 0,
        swatch_hex: "#637a4b",
        is_default: true,
        attributes: { Colour: "Olive" },
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-01T00:00:00Z",
      },
    ],
    options: [{ name: "Colour", values: ["Olive"], position: 0 }],
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    ...overrides,
  };
}

/** Every key anywhere in a JSON value, however deeply nested. */
function allKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((item) => allKeys(item, keys));
  else if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      allKeys(child, keys);
    }
  }
  return keys;
}

function expectNothingPrivate(body: unknown) {
  const text = JSON.stringify(body);
  const keys = allKeys(body);
  for (const field of [...PRIVATE_PRODUCT_FIELDS, ...PRIVATE_VARIANT_FIELDS]) {
    expect(keys.has(field), `"${field}" leaked`).toBe(false);
  }
  expect(text).not.toContain(String(COST));
  expect(text).not.toContain(String(VARIANT_COST));
  expect(text).not.toContain("8901234567890");
}

describe("toPublicProduct", () => {
  it("treats cost price and barcodes as private", () => {
    expect(PRIVATE_PRODUCT_FIELDS.sort()).toEqual(["barcode", "cost_price"]);
    expect(PRIVATE_VARIANT_FIELDS.sort()).toEqual(["barcode", "cost_price"]);
  });

  it("removes private fields from the product and every variant", () => {
    expectNothingPrivate(toPublicProduct(fullProduct()));
  });

  it("keeps the fields the storefront reads", () => {
    const product = toPublicProduct(fullProduct());
    expect(product).toMatchObject({
      id: "prod-1",
      slug: "halden-three-seater",
      sku: "RR-001",
      price: 54_000,
      compare_at_price: 60_000,
      stock_quantity: 3,
      low_stock_threshold: 5,
      track_inventory: true,
      inventory_policy: "deny",
      min_purchase_quantity: 1,
      weight_grams: 48_000,
      metadata: { specifications: { Material: "Teak" } },
    });
    expect(product.images).toHaveLength(1);
    expect(product.options).toHaveLength(1);
    expect(product.variants?.[0]).toMatchObject({
      id: "var-1",
      sku: "RR-001-OLIVE",
      stock: 2,
      swatch_hex: "#637a4b",
      is_default: true,
      attributes: { Colour: "Olive" },
    });
  });

  it("drops database columns that were never declared public", () => {
    const row = { ...fullProduct(), supplier_name: "Internal Supplier Co" } as Product;
    expect(JSON.stringify(toPublicProduct(row))).not.toContain("Internal Supplier Co");
  });

  it("does not change the product it was given", () => {
    const original = fullProduct();
    toPublicProduct(original);
    expect(original.cost_price).toBe(COST);
    expect(original.variants?.[0].cost_price).toBe(VARIANT_COST);
  });
});

describe("Public product endpoints never return private fields", () => {
  afterEach(() => vi.restoreAllMocks());

  it("GET /api/products", async () => {
    vi.spyOn(ProductService, "getProducts").mockResolvedValue({
      items: [fullProduct()],
      total: 1,
      page: 1,
      limit: 12,
      totalPages: 1,
    } as any);
    const res = await listProducts(new NextRequest("http://localhost/api/products"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.items[0].slug).toBe("halden-three-seater");
    expect(body.data.total).toBe(1);
    expectNothingPrivate(body);
  });

  it("GET /api/products/[slug]", async () => {
    vi.spyOn(ProductService, "getProductBySlug").mockResolvedValue(fullProduct());
    const res = await getProduct(new NextRequest("http://localhost/api/products/halden-three-seater"), {
      params: Promise.resolve({ slug: "halden-three-seater" }),
    });
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.price).toBe(54_000);
    expectNothingPrivate(body);
  });

  it("POST /api/products/lookup", async () => {
    vi.spyOn(RecommendationService, "getProductsByIds").mockResolvedValue([fullProduct()]);
    const res = await lookupProducts(
      new NextRequest("http://localhost/api/products/lookup", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.0.0.1" },
        body: JSON.stringify({ ids: ["0b8f6a3e-5d1c-4c1e-9a7a-2f4e8d9c1b11"] }),
      })
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(1);
    expectNothingPrivate(body);
  });

  it("POST /api/recommendations", async () => {
    vi.spyOn(RecommendationService, "getCartRecommendations").mockResolvedValue([fullProduct()]);
    const res = await recommend(
      new NextRequest("http://localhost/api/recommendations", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "10.0.0.2" },
        body: JSON.stringify({ productIds: ["5c2d7e9f-1a3b-4d6e-8f0a-9b8c7d6e5f22"], limit: 4 }),
      })
    );
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(1);
    expectNothingPrivate(body);
  });
});
