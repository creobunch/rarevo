import { CheckoutLeadDraft, ILeadRepository, NewEnquiry, NewsletterSubscriber } from "../interfaces/lead.repository.interface";
import type { CheckoutLead, CheckoutLeadStatus, Enquiry, EnquiryStatus } from "../../types/database";
import { SupabaseRepository } from "./base.repository";

// No anon policy on either table by design: an email list readable with the
// public key would be a harvestable customer list.
export class SupabaseLeadRepository extends SupabaseRepository implements ILeadRepository {
  private locked() {
    return this.serviceClient("no-anon-policy-by-design");
  }

  async upsertBackInStock(input: { productId: string; variantId?: string | null; email: string; userId?: string | null }): Promise<void> {
    const { error } = await this.locked().from("back_in_stock_requests").upsert(
      { product_id: input.productId, variant_id: input.variantId || null, email: input.email, user_id: input.userId || null, notified_at: null },
      { onConflict: "product_id,variant_id,email" }
    );
    if (error) throw new Error(`Failed to register interest: ${error.message}`);
  }

  async upsertNewsletter(input: { email: string; source: string }): Promise<void> {
    const { error } = await this.locked().from("newsletter_subscribers").upsert(
      { email: input.email, source: input.source, consented_at: new Date().toISOString(), unsubscribed_at: null },
      { onConflict: "email" }
    );
    if (error) throw new Error(`Failed to subscribe: ${error.message}`);
  }

  async unsubscribe(token: string): Promise<boolean> {
    const { data, error } = await this.locked()
      .from("newsletter_subscribers")
      .update({ unsubscribed_at: new Date().toISOString() })
      .eq("unsubscribe_token", token)
      .select("id");
    return !error && (data?.length ?? 0) > 0;
  }

  async pendingBackInStock(productId: string): Promise<{ id: string; email: string }[]> {
    const { data, error } = await this.locked()
      .from("back_in_stock_requests")
      .select("id, email")
      .eq("product_id", productId)
      .is("notified_at", null);
    return error ? [] : ((data || []) as { id: string; email: string }[]);
  }

  async createEnquiry(input: NewEnquiry): Promise<void> {
    const { error } = await this.locked().from("enquiries").insert(input);
    if (error) throw new Error(`Failed to save enquiry: ${error.message}`);
  }

  async listEnquiries(filter: { status?: EnquiryStatus; limit?: number } = {}): Promise<Enquiry[]> {
    let request = this.locked().from("enquiries").select("*").order("created_at", { ascending: false }).limit(filter.limit ?? 200);
    if (filter.status) request = request.eq("status", filter.status);
    const { data, error } = await request;
    if (error) throw new Error(`Failed to load enquiries: ${error.message}`);
    return (data || []) as Enquiry[];
  }

  async setEnquiryStatus(id: string, status: EnquiryStatus): Promise<boolean> {
    const { data, error } = await this.locked().from("enquiries").update({ status }).eq("id", id).select("id");
    return !error && (data?.length ?? 0) > 0;
  }

  async upsertCheckoutLead(draft: CheckoutLeadDraft): Promise<void> {
    const db = this.locked();
    const { data: existing } = await db.from("checkout_leads").select("id, status").eq("token", draft.token).maybeSingle();
    if (existing?.status === "converted") return;
    const row: Record<string, unknown> = {
      token: draft.token,
      address: draft.address ?? {},
      updated_at: new Date().toISOString(),
    };
    // Undefined/null fields keep what was typed earlier.
    for (const [key, value] of [["user_id", draft.userId], ["name", draft.name], ["email", draft.email], ["phone", draft.phone], ["currency", draft.currency]] as const) {
      if (value) row[key] = value;
    }
    if (draft.items?.length) {
      row.items = draft.items;
      row.cart_total = draft.cartTotal ?? 0;
    }
    if (existing?.status === "dismissed") row.status = "open";
    const { error } = existing
      ? await db.from("checkout_leads").update(row).eq("id", existing.id)
      : await db.from("checkout_leads").insert({ items: [], ...row });
    if (error) throw new Error(`Failed to save checkout lead: ${error.message}`);
  }

  async markCheckoutLeadConverted(token: string, orderNumber: string): Promise<void> {
    await this.locked()
      .from("checkout_leads")
      .update({ status: "converted", order_number: orderNumber, converted_at: new Date().toISOString() })
      .eq("token", token)
      .neq("status", "converted");
  }

  async listCheckoutLeads(filter: { status?: CheckoutLeadStatus; limit?: number } = {}): Promise<CheckoutLead[]> {
    let request = this.locked()
      .from("checkout_leads")
      .select("id, user_id, name, email, phone, address, items, cart_total, currency, status, order_number, admin_notes, created_at, updated_at, converted_at")
      .order("updated_at", { ascending: false })
      .limit(filter.limit ?? 300);
    if (filter.status) request = request.eq("status", filter.status);
    const { data, error } = await request;
    if (error) throw new Error(`Failed to load checkout leads: ${error.message}`);
    return ((data || []) as CheckoutLead[]).map((lead) => ({ ...lead, cart_total: Number(lead.cart_total ?? 0) }));
  }

  async updateCheckoutLead(id: string, data: { status?: CheckoutLeadStatus; admin_notes?: string | null }): Promise<boolean> {
    const patch: Record<string, unknown> = {};
    if (data.status) patch.status = data.status;
    if (data.admin_notes !== undefined) patch.admin_notes = data.admin_notes;
    if (Object.keys(patch).length === 0) return false;
    const { data: rows, error } = await this.locked().from("checkout_leads").update(patch).eq("id", id).select("id");
    return !error && (rows?.length ?? 0) > 0;
  }

  async countCheckoutLeads(status: CheckoutLeadStatus): Promise<number> {
    const { count, error } = await this.locked()
      .from("checkout_leads")
      .select("id", { count: "exact", head: true })
      .eq("status", status);
    return error ? 0 : count ?? 0;
  }

  async listNewsletter(limit = 5000): Promise<NewsletterSubscriber[]> {
    const { data, error } = await this.locked()
      .from("newsletter_subscribers")
      .select("id, email, source, consented_at, unsubscribed_at")
      .order("consented_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(`Failed to load subscribers: ${error.message}`);
    return (data || []) as NewsletterSubscriber[];
  }
}
