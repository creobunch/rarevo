import { BulkProductChanges, IProductRepository, ProductRelation } from "../interfaces/product.repository.interface";
import { Product, ProductVariant } from "../../types/database";
import { PaginatedResult, ProductFilterParams } from "../../types/commerce";
import { buildSet, execute, newId, query, queryOne, toJson, transaction, type Queryable } from "../../lib/db/mysql";
import { hydrateProducts, mapVariantRow } from "./product-rows";
import type { PriceWrite } from "../../lib/commerce/pricing-tools";
import { finiteRange } from "../../lib/catalog/filters";

/**
 * Columns that live on `products` itself. Anything else in an admin payload
 * (images, variants, the joined category) belongs to a child table and is
 * written separately — never forwarded to the products row.
 */
const PRODUCT_COLUMNS = [
  "name", "slug", "brand", "category_id", "short_description", "description", "price", "compare_at_price",
  "cost_price", "sku", "stock_quantity", "low_stock_threshold", "status", "featured", "badge_label", "badge_tone",
  "product_type", "barcode", "track_inventory", "inventory_policy", "requires_shipping", "min_purchase_quantity",
  "max_purchase_quantity", "sale_price", "sale_starts_at", "sale_ends_at", "published_at", "weight_grams",
  "length_cm", "width_cm", "height_cm", "seo_title", "seo_description", "tags", "currency", "metadata",
] as const;
const JSON_COLUMNS = ["tags", "metadata"] as const;
const DATE_COLUMNS = ["sale_starts_at", "sale_ends_at", "published_at"] as const;

const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** Escape LIKE wildcards in user input. */
const likeEscape = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

// Storefront visibility: active, and either never scheduled or already live.
/**
 * Ids of the categories matching `condition` (on alias `c`) and of every
 * category beneath them, at any depth. MySQL 8 and MariaDB 10.2+.
 */
const DESCENDANTS_OF = (condition: string) =>
  `WITH RECURSIVE tree AS (SELECT c.id FROM categories c WHERE ${condition} ` +
  `UNION ALL SELECT child.id FROM categories child JOIN tree ON child.parent_id = tree.id) SELECT id FROM tree`;

const PUBLISHED = "p.status = 'active' AND (p.published_at IS NULL OR p.published_at <= UTC_TIMESTAMP(3))";

export class MySqlProductRepository implements IProductRepository {
  async findById(id: string): Promise<Product | null> {
    const rows = await query("SELECT * FROM products WHERE id = ?", [id]);
    return (await hydrateProducts(rows))[0] ?? null;
  }

  async findBySlug(slug: string): Promise<Product | null> {
    const rows = await query("SELECT * FROM products WHERE slug = ?", [slug]);
    return (await hydrateProducts(rows))[0] ?? null;
  }

  async findAll(params: ProductFilterParams): Promise<PaginatedResult<Product>> {
    const limit = params.limit || 12;
    const page = params.page || 1;
    const where: string[] = [];
    const args: unknown[] = [];

    // Publish state: catalog reads default to live products only.
    if (params.status === undefined) where.push(PUBLISHED);
    else if (params.status !== "all") { where.push("p.status = ?"); args.push(params.status); }

    // A parent category lists the products of every category under it too.
    if (params.categorySlug) {
      const category = await queryOne<{ id: string }>("SELECT id FROM categories WHERE slug = ?", [params.categorySlug]);
      if (!category) return { items: [], total: 0, page, limit, totalPages: 0 };
      where.push(`p.category_id IN (${DESCENDANTS_OF("c.id = ?")})`);
      args.push(category.id);
    }
    if (params.searchQuery) { where.push("p.name LIKE ?"); args.push(`%${likeEscape(params.searchQuery)}%`); }
    if (params.featuredOnly) where.push("p.featured = 1");
    if (params.inStockOnly) where.push("p.stock_quantity > 0");
    if (params.categorySlugs?.length) {
      const slugs = [...new Set(params.categorySlugs)];
      const list = slugs.map(() => "?").join(", ");
      where.push(`p.category_id IN (${DESCENDANTS_OF(`c.slug IN (${list})`)})`);
      args.push(...slugs);
    }
    if (params.brand) { where.push("p.brand = ?"); args.push(params.brand); }
    if (params.brands?.length) {
      const brands = [...new Set(params.brands)];
      where.push(`p.brand IN (${brands.map(() => "?").join(", ")})`);
      args.push(...brands);
    }
    // Fragrance facets live in metadata: any chosen value matches.
    if (params.families?.length) {
      const families = [...new Set(params.families)];
      where.push(`(${families.map(() => "JSON_CONTAINS(JSON_EXTRACT(p.metadata, '$.fragrance.families'), JSON_QUOTE(?))").join(" OR ")})`);
      args.push(...families);
    }
    if (params.concentrations?.length) {
      const values = [...new Set(params.concentrations)];
      where.push(`JSON_UNQUOTE(JSON_EXTRACT(p.metadata, '$.specifications.Concentration')) IN (${values.map(() => "?").join(", ")})`);
      args.push(...values);
    }
    if (params.sizes?.length) {
      const values = [...new Set(params.sizes)];
      const list = values.map(() => "?").join(", ");
      // A bottle size lives in the product's specifications; an apparel size
      // is a variant option, and only counts while that variant can be bought.
      where.push(
        `(JSON_UNQUOTE(JSON_EXTRACT(p.metadata, '$.specifications.Size')) IN (${list})` +
          ` OR EXISTS (SELECT 1 FROM product_variants sv WHERE sv.product_id = p.id AND sv.is_active = 1` +
          ` AND (sv.stock > 0 OR p.track_inventory = 0)` +
          ` AND JSON_UNQUOTE(JSON_EXTRACT(sv.attributes, '$.Size')) IN (${list})))`
      );
      args.push(...values, ...values);
    }
    if (params.concerns?.length) {
      const concerns = [...new Set(params.concerns)];
      where.push(`(${concerns.map(() => "JSON_CONTAINS(p.tags, JSON_QUOTE(?))").join(" OR ")})`);
      args.push(...concerns);
    }
    // Price bounds arrive from the query string; only finite numbers apply.
    if (Number.isFinite(Number(params.minPrice)) && params.minPrice !== undefined) { where.push("p.price >= ?"); args.push(Number(params.minPrice)); }
    if (Number.isFinite(Number(params.maxPrice)) && params.maxPrice !== undefined) { where.push("p.price <= ?"); args.push(Number(params.maxPrice)); }
    const ranges = (params.priceRanges ?? []).map(finiteRange).filter((r) => r.min !== undefined || r.max !== undefined);
    if (ranges.length) {
      const clauses = ranges.map((r) => {
        const parts: string[] = [];
        if (r.min !== undefined) { parts.push("p.price >= ?"); args.push(r.min); }
        if (r.max !== undefined) { parts.push("p.price <= ?"); args.push(r.max); }
        return `(${parts.join(" AND ")})`;
      });
      where.push(`(${clauses.join(" OR ")})`);
    }

    const orderBy = {
      price_asc: "p.price ASC",
      price_desc: "p.price DESC",
      newest: "p.created_at DESC",
      name_asc: "p.name ASC",
      name_desc: "p.name DESC",
      featured: "p.featured DESC, p.created_at DESC",
      // Units sold, then the merchant's picks while there are few sales.
      bestselling: "COALESCE((SELECT ps.units_sold FROM product_stats ps WHERE ps.product_id = p.id), 0) DESC, p.featured DESC, p.created_at DESC",
    }[params.sortBy ?? "newest"] ?? "p.created_at DESC";

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
    const [{ total }] = await query<{ total: number }>(`SELECT COUNT(*) AS total FROM products p ${whereSql}`, args);
    const rows = await query(
      `SELECT p.* FROM products p ${whereSql} ORDER BY ${orderBy}, p.id ASC LIMIT ? OFFSET ?`,
      [...args, limit, (page - 1) * limit]
    );
    const count = Number(total);
    return { items: await hydrateProducts(rows), total: count, page, limit, totalPages: Math.ceil(count / limit) };
  }

  async getFeaturedProducts(limit = 4): Promise<Product[]> {
    const rows = await query(
      `SELECT p.* FROM products p WHERE p.featured = 1 AND ${PUBLISHED} ORDER BY p.created_at DESC LIMIT ?`, [limit]
    );
    return hydrateProducts(rows);
  }

  async getVariantsByProductId(productId: string): Promise<ProductVariant[]> {
    const rows = await query(
      "SELECT * FROM product_variants WHERE product_id = ? AND is_active = 1 ORDER BY position ASC", [productId]
    );
    return rows.map(mapVariantRow);
  }

  // ---------------------------------------------------------------- writes --

  private async writeChildren(conn: Queryable, productId: string, data: Record<string, any>): Promise<void> {
    const { images, variants, options, relations } = data;
    if (Array.isArray(images)) await this.replaceImages(conn, productId, images);
    // Options before variants: variants are the cartesian product of options.
    if (Array.isArray(options)) await this.replaceOptions(conn, productId, options);
    if (Array.isArray(variants)) await this.replaceVariants(conn, productId, variants);
    if (Array.isArray(relations)) await this.replaceRelations(conn, productId, relations);
  }

  /** Whole-list replacement; exactly one primary image. */
  private async replaceImages(conn: Queryable, productId: string, images: any[]): Promise<void> {
    await execute("DELETE FROM product_images WHERE product_id = ?", [productId], conn);
    const valid = images.filter((img) => img && typeof img.url === "string" && img.url.trim());
    const hasPrimary = valid.some((img) => img.is_primary);
    for (const [index, img] of valid.entries()) {
      await execute(
        "INSERT INTO product_images (id, product_id, url, alt_text, display_order, is_primary) VALUES (?, ?, ?, ?, ?, ?)",
        [
          newId(), productId, img.url.trim(), img.alt_text || "",
          Number.isFinite(Number(img.display_order)) ? Number(img.display_order) : index,
          (hasPrimary ? Boolean(img.is_primary) : index === 0) ? 1 : 0,
        ],
        conn
      );
    }
  }

  /**
   * Replace variant rows. Client-side ids ("var-new-1") are not database ids,
   * so those rows are inserted fresh; real UUIDs are kept so stock-ledger
   * references survive an edit. Only the first variant flagged default keeps
   * the flag (Postgres enforced this with a partial unique index).
   */
  private async replaceVariants(conn: Queryable, productId: string, variants: any[]): Promise<void> {
    const incoming = variants.filter((v) => v && v.sku);
    const keptIds = incoming.map((v) => v.id).filter(isUuid);
    await execute(
      `DELETE FROM product_variants WHERE product_id = ? ${keptIds.length ? "AND id NOT IN (?)" : ""}`,
      keptIds.length ? [productId, keptIds] : [productId],
      conn
    );
    let defaultTaken = false;
    for (const [index, v] of incoming.entries()) {
      const isDefault = Boolean(v.is_default) && !defaultTaken;
      if (isDefault) defaultTaken = true;
      const row = [
        isUuid(v.id) ? v.id : newId(),
        productId,
        String(v.sku),
        Number(v.price) || 0,
        v.compare_at_price != null ? Number(v.compare_at_price) : null,
        v.cost_price != null ? Number(v.cost_price) : null,
        Math.max(0, Number(v.stock) || 0),
        v.barcode || null,
        v.sale_price != null && v.sale_price !== "" ? Number(v.sale_price) : null,
        Number.isFinite(Number(v.position)) ? Number(v.position) : index,
        v.image_url || null,
        v.is_active !== undefined ? (v.is_active ? 1 : 0) : 1,
        typeof v.swatch_hex === "string" && /^#[0-9a-f]{6}$/i.test(v.swatch_hex) ? v.swatch_hex : null,
        isDefault ? 1 : 0,
        toJson(v.attributes || {}),
      ];
      await execute(
        `INSERT INTO product_variants
           (id, product_id, sku, price, compare_at_price, cost_price, stock, barcode, sale_price, position,
            image_url, is_active, swatch_hex, is_default, attributes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           sku = VALUES(sku), price = VALUES(price), compare_at_price = VALUES(compare_at_price),
           cost_price = VALUES(cost_price), stock = VALUES(stock), barcode = VALUES(barcode),
           sale_price = VALUES(sale_price), position = VALUES(position), image_url = VALUES(image_url),
           is_active = VALUES(is_active), swatch_hex = VALUES(swatch_hex), is_default = VALUES(is_default),
           attributes = VALUES(attributes)`,
        row,
        conn
      );
    }
  }

  /** Whole-list replacement; at most 3 option sets (Shopify's limit). */
  private async replaceOptions(conn: Queryable, productId: string, options: any[]): Promise<void> {
    await execute("DELETE FROM product_options WHERE product_id = ?", [productId], conn);
    const rows = options
      .filter((o) => o && typeof o.name === "string" && o.name.trim())
      .slice(0, 3)
      .map((o, index) => ({
        name: String(o.name).trim(),
        values: Array.isArray(o.values)
          ? Array.from(new Set(o.values.map((v: unknown) => String(v).trim()).filter((v: string) => v.length > 0)))
          : [],
        position: Number.isFinite(Number(o.position)) ? Number(o.position) : index,
      }))
      .filter((o) => o.values.length > 0);
    for (const o of rows) {
      await execute(
        "INSERT INTO product_options (id, product_id, name, `values`, position) VALUES (?, ?, ?, ?, ?)",
        [newId(), productId, o.name, toJson(o.values), o.position],
        conn
      );
    }
  }

  /** Merchant-curated relations; never a product related to itself. */
  private async replaceRelations(conn: Queryable, productId: string, relations: any[]): Promise<void> {
    await execute("DELETE FROM product_bundles WHERE product_id = ?", [productId], conn);
    const seen = new Set<string>();
    for (const [index, r] of relations.entries()) {
      if (!r || typeof r.related_product_id !== "string" || r.related_product_id === productId) continue;
      const type = ["bundle", "similar", "upsell"].includes(r.relation_type) ? r.relation_type : "similar";
      const key = `${r.related_product_id}:${type}`;
      if (seen.has(key)) continue;
      seen.add(key);
      await execute(
        "INSERT INTO product_bundles (id, product_id, related_product_id, relation_type, display_order) VALUES (?, ?, ?, ?, ?)",
        [newId(), productId, r.related_product_id, type, Number.isFinite(Number(r.display_order)) ? Number(r.display_order) : index],
        conn
      );
    }
  }

  async getRelations(productId: string): Promise<ProductRelation[]> {
    return query<ProductRelation>(
      "SELECT related_product_id, relation_type, display_order FROM product_bundles WHERE product_id = ? ORDER BY display_order ASC",
      [productId]
    );
  }

  async create(data: Partial<Product>): Promise<Product> {
    const id = newId();
    const { sql, params } = buildSet(
      { tags: [], metadata: {}, description: "", short_description: "", ...data } as Record<string, unknown>,
      PRODUCT_COLUMNS,
      { json: JSON_COLUMNS, dates: DATE_COLUMNS }
    );
    await transaction(async (conn) => {
      await execute(`INSERT INTO products SET id = ?, ${sql}`, [id, ...params], conn);
      await this.writeChildren(conn, id, data as Record<string, any>);
    });
    return (await this.findById(id)) as Product;
  }

  async update(id: string, data: Partial<Product>): Promise<Product | null> {
    const { sql, params } = buildSet(data as Record<string, unknown>, PRODUCT_COLUMNS, { json: JSON_COLUMNS, dates: DATE_COLUMNS });
    await transaction(async (conn) => {
      if (sql) await execute(`UPDATE products SET ${sql} WHERE id = ?`, [...params, id], conn);
      await this.writeChildren(conn, id, data as Record<string, any>);
    });
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    // Images, variants, options and the stock ledger cascade.
    const result = await execute("DELETE FROM products WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }

  /**
   * Copy a product as a draft, the way Shopify's "Duplicate" does. The copy is
   * never live, never featured and carries no launch date; variant ids and
   * stock stay with the original.
   */
  async duplicate(id: string, overrides: { name?: string; sku?: string } = {}): Promise<Product | null> {
    const source = await this.findById(id);
    if (!source) return null;

    const name = overrides.name?.trim() || `${source.name} (Copy)`;
    const baseSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    const slug = await this.nextAvailable("slug", baseSlug);
    const sku = await this.nextAvailable("sku", overrides.sku?.trim() || `${source.sku}-COPY`);

    const relations = await this.getRelations(id);
    return this.create({
      ...source,
      name, slug, sku,
      status: "draft", featured: false, published_at: null,
      images: source.images || [],
      options: source.options || [],
      variants: (source.variants || []).map((v, index) => ({ ...v, id: undefined as unknown as string, sku: `${sku}-${index + 1}`, stock: 0 })),
      relations,
    } as Partial<Product> & { relations: ProductRelation[] });
  }

  /** First free value of a unique column, appending -2, -3, ... */
  private async nextAvailable(column: "slug" | "sku", candidate: string): Promise<string> {
    const rows = await query<Record<string, string>>(
      `SELECT ${column} AS value FROM products WHERE ${column} LIKE ?`, [`${likeEscape(candidate)}%`]
    );
    const taken = new Set(rows.map((r) => String(r.value)));
    if (!taken.has(candidate)) return candidate;
    for (let n = 2; n < 500; n += 1) if (!taken.has(`${candidate}-${n}`)) return `${candidate}-${n}`;
    return `${candidate}-${Date.now()}`;
  }

  /** One change applied across a selection of products. */
  async bulkUpdate(ids: string[], changes: BulkProductChanges): Promise<number> {
    if (ids.length === 0) return 0;
    const patch: Record<string, unknown> = {};
    if (changes.status !== undefined) patch.status = changes.status;
    if (changes.featured !== undefined) patch.featured = changes.featured;
    if (changes.category_id !== undefined) patch.category_id = changes.category_id;
    // Publishing in bulk sets the launch date, or the products stay invisible.
    if (changes.status === "active") patch.published_at = new Date().toISOString();

    await transaction(async (conn) => {
      const { sql, params } = buildSet(patch, ["status", "featured", "category_id", "published_at"], { dates: ["published_at"] });
      if (sql) await execute(`UPDATE products SET ${sql} WHERE id IN (?)`, [...params, ids], conn);

      const percent = Number(changes.price_change_percent);
      if (Number.isFinite(percent) && percent !== 0) {
        const factor = 1 + percent / 100;
        // A sale price no longer below the new regular price would break the
        // table's own CHECK, so a stale markdown is cleared in the same step.
        await execute(
          `UPDATE products SET
             sale_price = IF(sale_price IS NOT NULL AND sale_price >= GREATEST(ROUND(price * ?, 2), 0), NULL, sale_price),
             price = GREATEST(ROUND(price * ?, 2), 0)
           WHERE id IN (?)`,
          [factor, factor, ids],
          conn
        );
      }
    });
    return ids.length;
  }

  async writePrices(writes: PriceWrite[]): Promise<number> {
    if (writes.length === 0) return 0;
    const toSqlDate = (value: string | null) =>
      value ? new Date(value).toISOString().slice(0, 23).replace("T", " ") : null;

    await transaction(async (conn) => {
      for (const w of writes) {
        // One statement per row: MySQL checks sale_price < price after the
        // whole row is updated, so the columns can move together.
        if (w.sale_window) {
          await execute(
            `UPDATE products SET price = ?, compare_at_price = ?, sale_price = ?, sale_starts_at = ?, sale_ends_at = ? WHERE id = ?`,
            [w.price, w.compare_at_price, w.sale_price, toSqlDate(w.sale_window.starts_at), toSqlDate(w.sale_window.ends_at), w.id],
            conn
          );
        } else {
          await execute(
            `UPDATE products SET price = ?, compare_at_price = ?, sale_price = ? WHERE id = ?`,
            [w.price, w.compare_at_price, w.sale_price, w.id],
            conn
          );
        }
        for (const v of w.variants) {
          await execute(
            `UPDATE product_variants SET price = ?, compare_at_price = ?, sale_price = ? WHERE id = ? AND product_id = ?`,
            [v.price, v.compare_at_price, v.sale_price, v.id, w.id],
            conn
          );
        }
      }
    });
    return writes.length;
  }
}

