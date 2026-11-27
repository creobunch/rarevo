import { BundleRelationType, IMerchandisingRepository, ProductStats } from "../interfaces/merchandising.repository.interface";
import { Product } from "../../types/database";
import { query } from "../../lib/db/mysql";
import { hydrateProducts } from "./product-rows";

/**
 * Recommendations and social proof. Everything returned is public catalog data
 * or an aggregate — never a customer, order or payment row. Failures degrade to
 * "no recommendations" rather than an error: a store must still sell.
 */
export class MySqlMerchandisingRepository implements IMerchandisingRepository {
  async getProductStats(productIds: string[]): Promise<Map<string, ProductStats>> {
    const stats = new Map<string, ProductStats>();
    if (productIds.length === 0) return stats;
    try {
      const rows = await query("SELECT * FROM product_stats WHERE product_id IN (?)", [productIds]);
      for (const row of rows) {
        stats.set(row.product_id, {
          product_id: row.product_id,
          review_count: Number(row.review_count) || 0,
          average_rating: Number(row.average_rating) || 0,
          units_sold: Number(row.units_sold) || 0,
          units_sold_30d: Number(row.units_sold_30d) || 0,
        });
      }
    } catch (error) {
      console.error("[merchandising] product_stats read failed:", (error as Error).message);
    }
    return stats;
  }

  /** Products most often in the same completed order as this one. */
  async getCoPurchasedProductIds(productId: string, limit: number): Promise<string[]> {
    try {
      const rows = await query<{ product_id: string }>(
        `SELECT other.product_id, COUNT(DISTINCT other.order_id) AS co_purchase_count
         FROM order_items self
         JOIN order_items other ON other.order_id = self.order_id AND other.product_id <> self.product_id
         JOIN orders o ON o.id = self.order_id
         JOIN products p ON p.id = other.product_id
         WHERE self.product_id = ?
           AND o.status NOT IN ('cancelled', 'failed', 'pending')
           AND p.status = 'active'
         GROUP BY other.product_id
         ORDER BY co_purchase_count DESC
         LIMIT ?`,
        [productId, Math.max(1, Math.min(limit, 12))]
      );
      return rows.map((r) => r.product_id);
    } catch (error) {
      console.error("[merchandising] co-purchase lookup failed:", (error as Error).message);
      return [];
    }
  }

  async getCuratedRelatedProductIds(productId: string, relationType: BundleRelationType, limit: number): Promise<string[]> {
    const rows = await query<{ related_product_id: string }>(
      `SELECT related_product_id FROM product_bundles
       WHERE product_id = ? AND relation_type = ? ORDER BY display_order ASC LIMIT ?`,
      [productId, relationType, limit]
    );
    return rows.map((r) => r.related_product_id);
  }

  async getActiveProductsByIds(productIds: string[]): Promise<Product[]> {
    if (productIds.length === 0) return [];
    const rows = await query("SELECT * FROM products WHERE id IN (?) AND status = 'active'", [productIds]);
    const byId = new Map((await hydrateProducts(rows)).map((p) => [p.id, p]));
    // Keep the caller's ranking: that order is the whole point of a recommendation.
    return productIds.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
  }

  async getBestSellerProductIds(limit: number, withinDays = 30): Promise<string[]> {
    const column = withinDays <= 30 ? "units_sold_30d" : "units_sold";
    try {
      const rows = await query<{ product_id: string }>(
        `SELECT product_id FROM product_stats WHERE ${column} > 0 ORDER BY ${column} DESC LIMIT ?`, [limit]
      );
      return rows.map((r) => r.product_id);
    } catch (error) {
      console.error("[merchandising] best-seller read failed:", (error as Error).message);
      return [];
    }
  }
}
