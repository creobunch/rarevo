import { CheckoutLeadDraft, ILeadRepository, NewEnquiry, NewsletterSubscriber } from "../interfaces/lead.repository.interface";
import type { CheckoutLead, CheckoutLeadStatus, Enquiry, EnquiryStatus } from "../../types/database";
import { execute, newId, parseJson, query, queryOne, toJson } from "../../lib/db/mysql";

/**
 * Same definition as db/migrations/004_checkout_leads.sql. Created on first
 * use as well, because a host that deploys by `git pull` + build never runs
 * migrations, and a missing table must not cost the store its leads.
 */
const CHECKOUT_LEADS_DDL = `CREATE TABLE IF NOT EXISTS checkout_leads (
    id CHAR(36) NOT NULL PRIMARY KEY,
    token CHAR(36) NOT NULL,
    user_id CHAR(36) NULL,
    name VARCHAR(160) NULL,
    email VARCHAR(254) NULL,
    phone VARCHAR(40) NULL,
    address JSON NOT NULL,
    items JSON NOT NULL,
    cart_total DECIMAL(12,2) NOT NULL DEFAULT 0,
    currency VARCHAR(8) NULL,
    status ENUM('open', 'contacted', 'converted', 'dismissed') NOT NULL DEFAULT 'open',
    order_number VARCHAR(40) NULL,
    admin_notes TEXT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    converted_at DATETIME(3) NULL,
    UNIQUE KEY uq_checkout_leads_token (token),
    KEY idx_checkout_leads_inbox (status, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`;

let leadsTableReady: Promise<void> | null = null;
function ensureLeadsTable(): Promise<void> {
  leadsTableReady ??= execute(CHECKOUT_LEADS_DDL).then(
    () => undefined,
    (error) => {
      leadsTableReady = null; // retry on the next call
      throw error;
    }
  );
  return leadsTableReady;
}

function mapLead(row: Record<string, any>): CheckoutLead {
  return {
    ...(row as CheckoutLead),
    address: parseJson(row.address, {}),
    items: parseJson(row.items, []),
    cart_total: Number(row.cart_total ?? 0),
  };
}

export class MySqlLeadRepository implements ILeadRepository {
  async upsertBackInStock(input: { productId: string; variantId?: string | null; email: string; userId?: string | null }): Promise<void> {
    // variant_id may be NULL, and UNIQUE treats NULLs as distinct, so the
    // "already on the list" check can't rely on ON DUPLICATE KEY alone.
    const updated = await execute(
      `UPDATE back_in_stock_requests SET notified_at = NULL, user_id = COALESCE(?, user_id)
       WHERE product_id = ? AND variant_id <=> ? AND email = ?`,
      [input.userId || null, input.productId, input.variantId || null, input.email]
    );
    if (updated.affectedRows > 0) return;
    await execute(
      "INSERT INTO back_in_stock_requests (id, product_id, variant_id, email, user_id) VALUES (?, ?, ?, ?, ?)",
      [newId(), input.productId, input.variantId || null, input.email, input.userId || null]
    );
  }

  async upsertNewsletter(input: { email: string; source: string }): Promise<void> {
    await execute(
      `INSERT INTO newsletter_subscribers (id, email, source, unsubscribe_token) VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE source = VALUES(source), consented_at = UTC_TIMESTAMP(3), unsubscribed_at = NULL`,
      [newId(), input.email, input.source, newId()]
    );
  }

  async unsubscribe(token: string): Promise<boolean> {
    const result = await execute(
      "UPDATE newsletter_subscribers SET unsubscribed_at = UTC_TIMESTAMP(3) WHERE unsubscribe_token = ?", [token]
    );
    return result.affectedRows > 0;
  }

  async pendingBackInStock(productId: string): Promise<{ id: string; email: string }[]> {
    return query<{ id: string; email: string }>(
      "SELECT id, email FROM back_in_stock_requests WHERE product_id = ? AND notified_at IS NULL", [productId]
    );
  }

  async createEnquiry(input: NewEnquiry): Promise<void> {
    await execute(
      `INSERT INTO enquiries (id, type, name, email, phone, company, product_id, product_name, quantity, message, visit_date, visit_time)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(), input.type, input.name, input.email, input.phone ?? null, input.company ?? null,
        input.product_id ?? null, input.product_name ?? null, input.quantity ?? null, input.message ?? null,
        input.visit_date ?? null, input.visit_time ?? null,
      ]
    );
  }

  async listEnquiries(filter: { status?: EnquiryStatus; limit?: number } = {}): Promise<Enquiry[]> {
    const rows = await query<Enquiry>(
      `SELECT * FROM enquiries ${filter.status ? "WHERE status = ?" : ""} ORDER BY created_at DESC LIMIT ?`,
      filter.status ? [filter.status, filter.limit ?? 200] : [filter.limit ?? 200]
    );
    return rows.map((row) => ({ ...row, created_at: new Date(row.created_at).toISOString() }));
  }

  async setEnquiryStatus(id: string, status: EnquiryStatus): Promise<boolean> {
    const result = await execute("UPDATE enquiries SET status = ? WHERE id = ?", [status, id]);
    return result.affectedRows > 0;
  }

  async upsertCheckoutLead(draft: CheckoutLeadDraft): Promise<void> {
    await ensureLeadsTable();
    // COALESCE keeps what was typed earlier when this save omits a field, and
    // a converted lead is left alone so a late autosave can't reopen it.
    await execute(
      `INSERT INTO checkout_leads (id, token, user_id, name, email, phone, address, items, cart_total, currency)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         user_id = IF(status = 'converted', user_id, COALESCE(VALUES(user_id), user_id)),
         name = IF(status = 'converted', name, COALESCE(VALUES(name), name)),
         email = IF(status = 'converted', email, COALESCE(VALUES(email), email)),
         phone = IF(status = 'converted', phone, COALESCE(VALUES(phone), phone)),
         address = IF(status = 'converted', address, VALUES(address)),
         items = IF(status = 'converted' OR JSON_LENGTH(VALUES(items)) = 0, items, VALUES(items)),
         cart_total = IF(status = 'converted' OR JSON_LENGTH(VALUES(items)) = 0, cart_total, VALUES(cart_total)),
         currency = IF(status = 'converted', currency, COALESCE(VALUES(currency), currency)),
         status = IF(status = 'dismissed', 'open', status),
         updated_at = IF(status = 'converted', updated_at, UTC_TIMESTAMP(3))`,
      [
        newId(), draft.token, draft.userId ?? null, draft.name ?? null, draft.email ?? null, draft.phone ?? null,
        toJson(draft.address ?? {}), toJson(draft.items ?? []), draft.cartTotal ?? 0, draft.currency ?? null,
      ]
    );
  }

  async markCheckoutLeadConverted(token: string, orderNumber: string): Promise<void> {
    await ensureLeadsTable();
    await execute(
      `UPDATE checkout_leads SET status = 'converted', order_number = ?, converted_at = UTC_TIMESTAMP(3)
       WHERE token = ? AND status <> 'converted'`,
      [orderNumber, token]
    );
  }

  async listCheckoutLeads(filter: { status?: CheckoutLeadStatus; limit?: number } = {}): Promise<CheckoutLead[]> {
    await ensureLeadsTable();
    const rows = await query(
      `SELECT id, user_id, name, email, phone, address, items, cart_total, currency, status, order_number,
              admin_notes, created_at, updated_at, converted_at
       FROM checkout_leads ${filter.status ? "WHERE status = ?" : ""} ORDER BY updated_at DESC LIMIT ?`,
      filter.status ? [filter.status, filter.limit ?? 300] : [filter.limit ?? 300]
    );
    return rows.map(mapLead);
  }

  async updateCheckoutLead(id: string, data: { status?: CheckoutLeadStatus; admin_notes?: string | null }): Promise<boolean> {
    await ensureLeadsTable();
    const sets: string[] = [];
    const params: unknown[] = [];
    if (data.status) { sets.push("status = ?"); params.push(data.status); }
    if (data.admin_notes !== undefined) { sets.push("admin_notes = ?"); params.push(data.admin_notes); }
    if (sets.length === 0) return false;
    // Staff notes must not look like fresh shopper activity.
    sets.push("updated_at = updated_at");
    const result = await execute(`UPDATE checkout_leads SET ${sets.join(", ")} WHERE id = ?`, [...params, id]);
    return result.affectedRows > 0;
  }

  async countCheckoutLeads(status: CheckoutLeadStatus): Promise<number> {
    await ensureLeadsTable();
    const row = await queryOne<{ n: number }>("SELECT COUNT(*) AS n FROM checkout_leads WHERE status = ?", [status]);
    return Number(row?.n ?? 0);
  }

  async listNewsletter(limit = 5000): Promise<NewsletterSubscriber[]> {
    return query<NewsletterSubscriber>(
      "SELECT id, email, source, consented_at, unsubscribed_at FROM newsletter_subscribers ORDER BY consented_at DESC LIMIT ?",
      [limit]
    );
  }
}
