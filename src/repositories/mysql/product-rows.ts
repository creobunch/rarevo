import { Category, Product, ProductImage, ProductOption, ProductVariant } from "../../types/database";
import { parseJson, query, type Queryable } from "../../lib/db/mysql";

/**
 * One place that turns MySQL rows into the Product graph the app uses, so the
 * listing, the product page, the cart and order history can never disagree on
 * what a product looks like. Children are loaded in one query per table for a
 * whole page of products, not one query per product.
 */

export function mapProductRow(row: Record<string, any>): Product {
  return {
    ...(row as Product),
    tags: parseJson<string[]>(row.tags, []),
    metadata: parseJson<Record<string, any>>(row.metadata, {}),
  };
}

export function mapVariantRow(row: Record<string, any>): ProductVariant {
  return { ...(row as ProductVariant), attributes: parseJson<Record<string, string>>(row.attributes, {}) };
}

export function mapOptionRow(row: Record<string, any>): ProductOption {
  return { ...(row as ProductOption), values: parseJson<string[]>(row.values, []) };
}

export function mapCategoryRow(row: Record<string, any>): Category {
  return { ...(row as Category), metadata: parseJson(row.metadata, {}) };
}

function groupBy<T extends Record<string, any>>(rows: T[], key: string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) {
    const list = map.get(row[key]) ?? [];
    list.push(row);
    map.set(row[key], list);
  }
  return map;
}

/** Attach category, images, variants and options to product rows, in order. */
export async function hydrateProducts(rows: Record<string, any>[], db?: Queryable): Promise<Product[]> {
  if (rows.length === 0) return [];
  const products = rows.map(mapProductRow);
  const ids = products.map((p) => p.id);
  const categoryIds = [...new Set(products.map((p) => p.category_id).filter(Boolean))] as string[];

  const [images, variants, options, categories] = await Promise.all([
    query<ProductImage>("SELECT * FROM product_images WHERE product_id IN (?) ORDER BY display_order ASC", [ids], db),
    query("SELECT * FROM product_variants WHERE product_id IN (?) ORDER BY position ASC, created_at ASC", [ids], db),
    query("SELECT * FROM product_options WHERE product_id IN (?) ORDER BY position ASC", [ids], db),
    categoryIds.length
      ? query("SELECT * FROM categories WHERE id IN (?)", [categoryIds], db)
      : Promise.resolve([] as Record<string, any>[]),
  ]);

  const imagesBy = groupBy(images, "product_id");
  const variantsBy = groupBy(variants.map(mapVariantRow), "product_id");
  const optionsBy = groupBy(options.map(mapOptionRow) as Array<ProductOption & { product_id: string }>, "product_id");
  const categoryById = new Map(categories.map((c) => [c.id as string, mapCategoryRow(c)]));

  return products.map((p) => ({
    ...p,
    category: p.category_id ? categoryById.get(p.category_id) ?? null : null,
    images: imagesBy.get(p.id) ?? [],
    variants: variantsBy.get(p.id) ?? [],
    options: optionsBy.get(p.id) ?? [],
  }));
}

/** Full products for a set of ids, keyed by id. */
export async function loadProductsById(ids: string[], db?: Queryable): Promise<Map<string, Product>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const rows = await query("SELECT * FROM products WHERE id IN (?)", [unique], db);
  const products = await hydrateProducts(rows, db);
  return new Map(products.map((p) => [p.id, p]));
}
