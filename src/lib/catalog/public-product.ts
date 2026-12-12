import type { Product, ProductVariant } from "@/types/database";

/**
 * The product a shopper's browser (or the mobile app) is allowed to see.
 *
 * Products are read from the database whole, because the admin panel and the
 * server-side commerce code (cart totals, stock reservation) need every
 * column. Anything that leaves the server for the public storefront goes
 * through `toPublicProduct` first, so internal figures such as the cost price
 * never reach a page, a JSON response or the app.
 *
 * Every field is listed below as public or private, and TypeScript refuses to
 * build if a field is added to `Product` or `ProductVariant` without being
 * listed. A column that reaches the object without being in the type (a new
 * database column, say) is dropped, so new data stays private until someone
 * decides it is public.
 *
 * Stock levels stay public on purpose: the storefront uses them to show
 * "sold out", "only a few left" and to cap the quantity picker.
 */

type Visibility = "public" | "private";

const PRODUCT_FIELDS = {
  id: "public",
  name: "public",
  slug: "public",
  description: "public",
  short_description: "public",
  sku: "public",
  price: "public",
  compare_at_price: "public",
  cost_price: "private",
  currency: "public",
  stock_quantity: "public",
  low_stock_threshold: "public",
  status: "public",
  featured: "public",
  badge_label: "public",
  badge_tone: "public",
  category_id: "public",
  category: "public",
  brand: "public",
  product_type: "public",
  barcode: "private",
  tags: "public",
  track_inventory: "public",
  inventory_policy: "public",
  requires_shipping: "public",
  min_purchase_quantity: "public",
  max_purchase_quantity: "public",
  sale_price: "public",
  sale_starts_at: "public",
  sale_ends_at: "public",
  published_at: "public",
  weight_grams: "public",
  length_cm: "public",
  width_cm: "public",
  height_cm: "public",
  seo_title: "public",
  seo_description: "public",
  metadata: "public",
  images: "public",
  variants: "public",
  options: "public",
  created_at: "public",
  updated_at: "public",
} as const satisfies Record<keyof Product, Visibility>;

const VARIANT_FIELDS = {
  id: "public",
  product_id: "public",
  sku: "public",
  price: "public",
  compare_at_price: "public",
  cost_price: "private",
  stock: "public",
  sale_price: "public",
  image_url: "public",
  barcode: "private",
  is_active: "public",
  position: "public",
  swatch_hex: "public",
  is_default: "public",
  attributes: "public",
  created_at: "public",
  updated_at: "public",
} as const satisfies Record<keyof ProductVariant, Visibility>;

type PrivateKeys<T extends Record<string, Visibility>> = {
  [K in keyof T]: T[K] extends "private" ? K : never;
}[keyof T];

export type PublicProductVariant = Omit<ProductVariant, PrivateKeys<typeof VARIANT_FIELDS>>;

export type PublicProduct = Omit<Product, PrivateKeys<typeof PRODUCT_FIELDS> | "variants"> & {
  variants?: PublicProductVariant[];
};

/** Field names that must never appear in a public product or variant. */
export const PRIVATE_PRODUCT_FIELDS = Object.keys(PRODUCT_FIELDS).filter(
  (key) => PRODUCT_FIELDS[key as keyof Product] === "private"
);
export const PRIVATE_VARIANT_FIELDS = Object.keys(VARIANT_FIELDS).filter(
  (key) => VARIANT_FIELDS[key as keyof ProductVariant] === "private"
);

function pick<T extends object>(source: T, fields: Record<string, Visibility>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, visibility] of Object.entries(fields)) {
    if (visibility === "public" && key in source) out[key] = (source as Record<string, unknown>)[key];
  }
  return out;
}

export function toPublicVariant(variant: ProductVariant): PublicProductVariant {
  return pick(variant, VARIANT_FIELDS) as unknown as PublicProductVariant;
}

export function toPublicProduct(product: Product): PublicProduct {
  const out = pick(product, PRODUCT_FIELDS);
  if (Array.isArray(product.variants)) out.variants = product.variants.map(toPublicVariant);
  return out as unknown as PublicProduct;
}

export function toPublicProducts(products: Product[]): PublicProduct[] {
  return products.map(toPublicProduct);
}

/**
 * For lists that pair each product with extra data, such as
 * `RecommendationService.withStats`.
 */
export function withPublicProduct<T extends { product: Product }>(
  entries: T[]
): Array<Omit<T, "product"> & { product: PublicProduct }> {
  return entries.map((entry) => ({ ...entry, product: toPublicProduct(entry.product) }));
}
