import { IOrderRepository } from "../interfaces/order.repository.interface";
import { Order, OrderItem, OrderStatus, OrderStatusHistory, Payment, Refund } from "../../types/database";
import { execute, isDuplicateKeyError, newId, parseJson, query, queryOne, toJson, transaction } from "../../lib/db/mysql";

/** Payment record states that are also valid order payment states. */
const ORDER_PAYMENT_STATUSES = new Set(["pending", "authorized", "captured", "failed", "refunded", "partially_refunded"]);

/**
 * Orders with their items, payments and status history attached.
 *
 * Guest orders have no user_id; the order number (CSPRNG-generated) is the
 * capability, and OrderService.getOrderForViewer() decides who may see an
 * order reached by URL. findByUserId filters on the owner itself — the only
 * thing between one customer and another's order history.
 */

function mapOrder(row: Record<string, any>): Order {
  return {
    ...(row as Order),
    shipping_address: parseJson(row.shipping_address, {} as Order["shipping_address"]),
    billing_address: parseJson(row.billing_address, {} as Order["billing_address"]),
    shipping_method: parseJson(row.shipping_method, {} as Order["shipping_method"]),
  };
}

const mapPayment = (row: Record<string, any>): Payment => ({ ...(row as Payment), payload: parseJson(row.payload, {}) });
const mapItem = (row: Record<string, any>): OrderItem => ({
  ...(row as OrderItem),
  attributes_snapshot: parseJson(row.attributes_snapshot, {}),
});

function group<T extends { order_id: string }>(rows: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) map.set(row.order_id, [...(map.get(row.order_id) ?? []), row]);
  return map;
}

async function withChildren(rows: Record<string, any>[]): Promise<Order[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id as string);
  const [items, payments, history] = await Promise.all([
    query("SELECT * FROM order_items WHERE order_id IN (?) ORDER BY created_at ASC", [ids]),
    query("SELECT * FROM payments WHERE order_id IN (?) ORDER BY created_at ASC", [ids]),
    query<OrderStatusHistory>("SELECT * FROM order_status_history WHERE order_id IN (?) ORDER BY created_at ASC", [ids]),
  ]);
  const itemsBy = group(items.map(mapItem));
  const paymentsBy = group(payments.map(mapPayment));
  const historyBy = group(history);
  return rows.map((row) => ({
    ...mapOrder(row),
    items: itemsBy.get(row.id) ?? [],
    payments: paymentsBy.get(row.id) ?? [],
    history: historyBy.get(row.id) ?? [],
  }));
}

const likeEscape = (value: string) => value.replace(/[\\%_]/g, (c) => `\\${c}`);

export class MySqlOrderRepository implements IOrderRepository {
  async findById(id: string): Promise<Order | null> {
    return (await withChildren(await query("SELECT * FROM orders WHERE id = ?", [id])))[0] ?? null;
  }

  async findByOrderNumber(orderNumber: string): Promise<Order | null> {
    return (await withChildren(await query("SELECT * FROM orders WHERE order_number = ?", [orderNumber])))[0] ?? null;
  }

  async findByUserId(userId: string): Promise<Order[]> {
    return withChildren(await query("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", [userId]));
  }

  /** Merchant order list. Callers are gated by requireAdmin(). */
  async findAllAdmin(status?: string, search?: string): Promise<Order[]> {
    const where: string[] = [];
    const params: unknown[] = [];
    if (status && status !== "all") { where.push("status = ?"); params.push(status); }
    if (search?.trim()) {
      // Staff search by whatever the customer tells them: order number, email or phone.
      const like = `%${likeEscape(search.trim())}%`;
      where.push("(order_number LIKE ? OR guest_email LIKE ? OR guest_phone LIKE ?)");
      params.push(like, like, like);
    }
    const rows = await query(
      `SELECT * FROM orders ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY created_at DESC`, params
    );
    return withChildren(rows);
  }

  /** Order, its items and the first history entry are written together or not at all. */
  async createOrder(
    order: Omit<Order, "id" | "created_at" | "updated_at" | "items" | "payments" | "history">,
    items: Omit<OrderItem, "id" | "order_id" | "created_at">[]
  ): Promise<Order> {
    const id = newId();
    await transaction(async (conn) => {
      await execute(
        `INSERT INTO orders
           (id, order_number, user_id, guest_email, guest_phone, status, payment_status, subtotal, discount_amount,
            shipping_amount, tax_amount, total_amount, currency, shipping_address, billing_address, shipping_method,
            coupon_code, coupon_discount, customer_notes, admin_notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id, order.order_number, order.user_id ?? null, order.guest_email ?? null, order.guest_phone ?? null,
          order.status, order.payment_status, order.subtotal, order.discount_amount, order.shipping_amount,
          order.tax_amount, order.total_amount, order.currency, toJson(order.shipping_address),
          toJson(order.billing_address), toJson(order.shipping_method), order.coupon_code ?? null,
          order.coupon_discount ?? 0, order.customer_notes ?? null, order.admin_notes ?? null,
        ],
        conn
      );
      for (const item of items) {
        await execute(
          `INSERT INTO order_items
             (id, order_id, product_id, variant_id, product_name_snapshot, sku_snapshot, price_snapshot,
              image_snapshot, quantity, total_price, attributes_snapshot)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            newId(), id, item.product_id ?? null, item.variant_id ?? null, item.product_name_snapshot, item.sku_snapshot,
            item.price_snapshot, item.image_snapshot ?? null, item.quantity, item.total_price,
            toJson(item.attributes_snapshot ?? {}),
          ],
          conn
        );
      }
      await execute(
        "INSERT INTO order_status_history (id, order_id, status, notes) VALUES (?, ?, ?, 'Order created')",
        [newId(), id, order.status],
        conn
      );
    });
    return (await this.findById(id)) as Order;
  }

  async updateOrderStatus(orderId: string, status: OrderStatus, notes?: string, changedBy?: string): Promise<void> {
    await transaction(async (conn) => {
      const result = await execute("UPDATE orders SET status = ? WHERE id = ?", [status, orderId], conn);
      if (result.affectedRows === 0) throw new Error("Failed to update order status");
      await execute(
        "INSERT INTO order_status_history (id, order_id, status, notes, changed_by) VALUES (?, ?, ?, ?, ?)",
        [newId(), orderId, status, notes ?? null, changedBy || null],
        conn
      );
    });
  }

  async addPayment(payment: Omit<Payment, "id" | "created_at" | "updated_at">): Promise<Payment> {
    const id = newId();
    await execute(
      `INSERT INTO payments (id, order_id, payment_provider, provider_order_id, transaction_id, amount, currency, status, signature, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id, payment.order_id, payment.payment_provider, payment.provider_order_id ?? null, payment.transaction_id ?? null,
        payment.amount, payment.currency, payment.status, payment.signature ?? null, toJson(payment.payload ?? {}),
      ]
    );
    const row = await queryOne("SELECT * FROM payments WHERE id = ?", [id]);
    if (!row) throw new Error("Failed to add payment");
    return mapPayment(row);
  }

  async updatePaymentStatus(paymentId: string, status: string, providerOrderId?: string, transactionId?: string): Promise<void> {
    const result = await execute(
      `UPDATE payments SET status = ?,
         provider_order_id = COALESCE(?, provider_order_id),
         transaction_id = COALESCE(?, transaction_id)
       WHERE id = ?`,
      [status, providerOrderId || null, transactionId || null, paymentId]
    );
    if (result.affectedRows === 0) throw new Error("Failed to update payment status");
    // Keep the order's own payment status in step, so order lists and the
    // receipt show "captured" once the money is in (cash on delivery included).
    if (ORDER_PAYMENT_STATUSES.has(status)) {
      await execute(
        "UPDATE orders o JOIN payments p ON p.order_id = o.id SET o.payment_status = ? WHERE p.id = ?",
        [status, paymentId]
      );
    }
  }

  async createRefund(refund: Omit<Refund, "id" | "created_at">): Promise<Refund> {
    const id = newId();
    await execute(
      "INSERT INTO refunds (id, payment_id, order_id, amount, reason, status, provider_refund_id) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [id, refund.payment_id, refund.order_id, refund.amount, refund.reason ?? null, refund.status || "completed", refund.provider_refund_id ?? null]
    );
    const row = await queryOne<Refund>("SELECT * FROM refunds WHERE id = ?", [id]);
    if (!row) throw new Error("Failed to create refund");
    return row;
  }

  /** Webhook idempotency: the unique (provider, event_id) key rejects replays. */
  async recordProcessedWebhook(provider: string, eventId: string, eventType: string, payload: unknown): Promise<boolean> {
    try {
      await execute(
        "INSERT INTO processed_webhooks (id, provider, event_id, event_type, payload) VALUES (?, ?, ?, ?, ?)",
        [newId(), provider, eventId, eventType, toJson(payload ?? {})]
      );
      return true;
    } catch (error) {
      if (isDuplicateKeyError(error)) return false;
      throw error;
    }
  }

  async getOrderPayments(orderId: string): Promise<Payment[]> {
    return (await query("SELECT * FROM payments WHERE order_id = ? ORDER BY created_at DESC", [orderId])).map(mapPayment);
  }

  async attachGuestOrders(orderIds: string[], userId: string): Promise<number> {
    if (orderIds.length === 0) return 0;
    const result = await execute("UPDATE orders SET user_id = ? WHERE id IN (?) AND user_id IS NULL", [userId, orderIds]);
    return result.affectedRows;
  }

  /**
   * Has this shopper ordered before, under any identity this order could carry?
   *
   * The phone comparison strips formatting on both sides and matches the last
   * nine digits, because the same customer types "+971 56 557 5999",
   * "0565575999" and "565575999" on different visits and a welcome offer that
   * can be re-claimed by reformatting a phone number is not an offer, it is a
   * leak.
   */
  async hasPreviousOrder(identity: { userId?: string | null; email?: string | null; phone?: string | null }): Promise<boolean> {
    const where: string[] = [];
    const params: unknown[] = [];

    if (identity.userId) {
      where.push("user_id = ?");
      params.push(identity.userId);
    }

    const email = identity.email?.trim().toLowerCase();
    if (email) {
      where.push("LOWER(guest_email) = ?");
      params.push(email);
    }

    const digits = (identity.phone || "").replace(/\D/g, "");
    if (digits.length >= 7) {
      where.push(
        "REPLACE(REPLACE(REPLACE(REPLACE(COALESCE(guest_phone, ''), ' ', ''), '-', ''), '+', ''), '(', '') LIKE ?"
      );
      params.push(`%${digits.slice(-9)}`);
    }

    // No identity to match on means nothing is known yet, so nothing is claimed.
    if (where.length === 0) return false;

    const row = await queryOne(
      `SELECT 1 AS found FROM orders WHERE ${where.join(" OR ")} LIMIT 1`,
      params
    );
    return Boolean(row);
  }

  async attachGuestOrdersByEmail(email: string, userId: string): Promise<number> {
    const result = await execute(
      "UPDATE orders SET user_id = ? WHERE user_id IS NULL AND LOWER(guest_email) = ?",
      [userId, email.trim().toLowerCase()]
    );
    return result.affectedRows;
  }
}
