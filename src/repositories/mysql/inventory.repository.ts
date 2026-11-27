import { IInventoryRepository } from "../interfaces/inventory.repository.interface";
import { InventoryTransaction } from "../../types/database";
import { execute, newId, query, queryOne, transaction, type Queryable } from "../../lib/db/mysql";

/**
 * Stock levels and the movement ledger. Every stock change locks the row it
 * changes (SELECT ... FOR UPDATE) inside a transaction and writes the ledger
 * entry in the same transaction — the MySQL equivalent of the Postgres
 * decrement_product_stock_atomic() function — so two checkouts racing for the
 * last unit cannot both succeed.
 */
async function recordMovement(
  conn: Queryable,
  row: { productId: string; variantId?: string | null; change: number; type: InventoryTransaction["transaction_type"]; referenceId?: string | null; note?: string | null }
): Promise<void> {
  await execute(
    `INSERT INTO inventory_transactions (id, product_id, variant_id, quantity_change, transaction_type, reference_id, note)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [newId(), row.productId, row.variantId ?? null, row.change, row.type, row.referenceId ?? null, row.note ?? null],
    conn
  );
}

export class MySqlInventoryRepository implements IInventoryRepository {
  async getStock(productId: string, variantId?: string): Promise<number> {
    const row = variantId
      ? await queryOne<{ stock: number }>("SELECT stock FROM product_variants WHERE id = ?", [variantId])
      : await queryOne<{ stock: number }>("SELECT stock_quantity AS stock FROM products WHERE id = ?", [productId]);
    return row ? Number(row.stock) : 0;
  }

  async reserveStock(productId: string, quantity: number, variantId?: string, referenceId?: string): Promise<boolean> {
    return this.decrementStockAtomic(productId, quantity, variantId, `Reservation ${referenceId}`);
  }

  async releaseStock(referenceId: string): Promise<void> {
    await transaction(async (conn) => {
      const tx = await queryOne<InventoryTransaction>(
        "SELECT * FROM inventory_transactions WHERE note = ? ORDER BY created_at DESC LIMIT 1",
        [`Reservation ${referenceId}`],
        conn
      );
      if (!tx) return;
      const amount = Math.abs(tx.quantity_change);
      if (tx.variant_id) {
        await execute("UPDATE product_variants SET stock = stock + ? WHERE id = ?", [amount, tx.variant_id], conn);
      }
      await execute("UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?", [amount, tx.product_id], conn);
      await recordMovement(conn, {
        productId: tx.product_id, variantId: tx.variant_id, change: amount,
        type: "cancellation", referenceId, note: "Released reservation",
      });
    });
  }

  async decrementStockAtomic(productId: string, quantity: number, variantId?: string, note?: string): Promise<boolean> {
    try {
      return await transaction(async (conn) => {
        if (variantId) {
          const variant = await queryOne<{ stock: number }>(
            "SELECT stock FROM product_variants WHERE id = ? AND product_id = ? FOR UPDATE", [variantId, productId], conn
          );
          if (!variant || variant.stock < quantity) return false;
          await execute("UPDATE product_variants SET stock = stock - ? WHERE id = ?", [quantity, variantId], conn);
          // Keep the product total in step, without letting it go negative.
          await execute(
            "UPDATE products SET stock_quantity = GREATEST(stock_quantity - ?, 0) WHERE id = ?", [quantity, productId], conn
          );
        } else {
          const product = await queryOne<{ stock: number }>(
            "SELECT stock_quantity AS stock FROM products WHERE id = ? FOR UPDATE", [productId], conn
          );
          if (!product || product.stock < quantity) return false;
          await execute("UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?", [quantity, productId], conn);
        }
        await recordMovement(conn, { productId, variantId, change: -quantity, type: "sale", note: note || "Order Sale" });
        return true;
      });
    } catch (error) {
      console.error("Atomic stock decrement failed:", error);
      return false;
    }
  }

  /**
   * Set an absolute stock level and record the difference in the ledger. The
   * admin form thinks in counts ("this size now has 12"), the ledger in deltas.
   */
  async setStock(productId: string, variantId: string | null | undefined, newQuantity: number, reason: string): Promise<boolean> {
    const target = Math.max(0, Math.trunc(Number(newQuantity) || 0));
    await transaction(async (conn) => {
      let current: number;
      if (variantId) {
        const row = await queryOne<{ stock: number }>(
          "SELECT stock FROM product_variants WHERE id = ? FOR UPDATE", [variantId], conn
        );
        if (!row) throw new Error("Variant not found");
        current = Number(row.stock);
        await execute("UPDATE product_variants SET stock = ? WHERE id = ?", [target, variantId], conn);
        // Keep the product total equal to the sum of its active variants.
        await execute(
          `UPDATE products SET stock_quantity =
             (SELECT COALESCE(SUM(stock), 0) FROM product_variants WHERE product_id = ? AND is_active = 1)
           WHERE id = ?`,
          [productId, productId],
          conn
        );
      } else {
        const row = await queryOne<{ stock: number }>(
          "SELECT stock_quantity AS stock FROM products WHERE id = ? FOR UPDATE", [productId], conn
        );
        if (!row) throw new Error("Product not found");
        current = Number(row.stock);
        await execute("UPDATE products SET stock_quantity = ? WHERE id = ?", [target, productId], conn);
      }
      // A no-op adjustment is still recorded: it evidences the stock check.
      await recordMovement(conn, {
        productId, variantId, change: target - current, type: "adjustment", note: reason || "Manual stock adjustment",
      });
    });
    return true;
  }

  async getTransactions(productId?: string, limit = 100): Promise<InventoryTransaction[]> {
    return query<InventoryTransaction>(
      `SELECT * FROM inventory_transactions ${productId ? "WHERE product_id = ?" : ""} ORDER BY created_at DESC LIMIT ?`,
      productId ? [productId, limit] : [limit]
    );
  }
}
