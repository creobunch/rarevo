import { ICouponRepository } from "../interfaces/coupon.repository.interface";
import { Coupon } from "../../types/database";
import { buildSet, execute, isDuplicateKeyError, newId, parseJson, query, queryOne, transaction } from "../../lib/db/mysql";

// Columns a caller may set. usage_count is owned by recordUsage() and must
// never be rewritten from an admin form.
const WRITABLE = [
  "code", "discount_type", "discount_value", "min_order_value", "max_discount_amount",
  "start_date", "end_date", "usage_limit", "per_customer_limit", "product_ids", "category_ids", "is_active",
] as const;
const JSON_COLUMNS = ["product_ids", "category_ids"] as const;
const DATE_COLUMNS = ["start_date", "end_date"] as const;

function mapCoupon(row: Record<string, any>): Coupon {
  return {
    ...(row as Coupon),
    product_ids: parseJson(row.product_ids, []),
    category_ids: parseJson(row.category_ids, []),
  };
}

function normalise(data: Partial<Coupon>): Record<string, unknown> {
  const row: Record<string, unknown> = { ...data };
  if (typeof row.code === "string") row.code = row.code.trim().toUpperCase();
  return row;
}

export class MySqlCouponRepository implements ICouponRepository {
  async findAll(): Promise<Coupon[]> {
    return (await query("SELECT * FROM coupons ORDER BY created_at DESC")).map(mapCoupon);
  }

  async findByCode(code: string): Promise<Coupon | null> {
    const row = await queryOne("SELECT * FROM coupons WHERE code = ?", [code.trim().toUpperCase()]);
    return row ? mapCoupon(row) : null;
  }

  async findById(id: string): Promise<Coupon | null> {
    const row = await queryOne("SELECT * FROM coupons WHERE id = ?", [id]);
    return row ? mapCoupon(row) : null;
  }

  async create(data: Partial<Coupon>): Promise<Coupon> {
    const id = newId();
    const { sql, params } = buildSet(
      { product_ids: [], category_ids: [], ...normalise(data) }, WRITABLE, { json: JSON_COLUMNS, dates: DATE_COLUMNS }
    );
    try {
      await execute(`INSERT INTO coupons SET id = ?, ${sql}`, [id, ...params]);
    } catch (error) {
      if (isDuplicateKeyError(error)) throw new Error("A coupon with that code already exists.");
      throw error;
    }
    const created = await this.findById(id);
    if (!created) throw new Error("Failed to create coupon");
    return created;
  }

  async update(id: string, data: Partial<Coupon>): Promise<Coupon | null> {
    const { sql, params } = buildSet(normalise(data), WRITABLE, { json: JSON_COLUMNS, dates: DATE_COLUMNS });
    if (sql) {
      try {
        await execute(`UPDATE coupons SET ${sql} WHERE id = ?`, [...params, id]);
      } catch (error) {
        if (isDuplicateKeyError(error)) throw new Error("A coupon with that code already exists.");
        throw error;
      }
    }
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const result = await execute("DELETE FROM coupons WHERE id = ?", [id]);
    return result.affectedRows > 0;
  }

  // The usage row enforces one use per customer (unique coupon_id + user_id);
  // the counter increments in the same transaction, so the two never disagree.
  async recordUsage(couponId: string, userId?: string, orderId?: string): Promise<void> {
    await transaction(async (conn) => {
      try {
        await execute(
          "INSERT INTO coupon_usages (id, coupon_id, user_id, order_id) VALUES (?, ?, ?, ?)",
          [newId(), couponId, userId || null, orderId || null],
          conn
        );
      } catch (error) {
        if (isDuplicateKeyError(error)) throw new Error("Coupon already used by this customer");
        throw new Error("Failed to record coupon usage");
      }
      await execute("UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?", [couponId], conn);
    });
  }

  async validateCouponForUser(couponId: string, userId?: string): Promise<boolean> {
    if (!userId) return true; // guests aren't tracked per customer
    const coupon = await this.findById(couponId);
    if (!coupon) return false;
    const [{ used }] = await query<{ used: number }>(
      "SELECT COUNT(*) AS used FROM coupon_usages WHERE coupon_id = ? AND user_id = ?", [couponId, userId]
    );
    return Number(used) < (coupon.per_customer_limit || 1);
  }
}
