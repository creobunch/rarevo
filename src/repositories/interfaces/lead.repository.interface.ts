import type { CheckoutLead, CheckoutLeadStatus, Enquiry, EnquiryStatus } from "../../types/database";

export interface NewsletterSubscriber {
  id: string;
  email: string;
  source: string | null;
  consented_at: string;
  unsubscribed_at: string | null;
}

export type NewEnquiry = Omit<Enquiry, "id" | "status" | "created_at">;

/** What checkout autosave writes. Fields left undefined are kept as they were. */
export interface CheckoutLeadDraft {
  token: string;
  userId?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  address: CheckoutLead["address"];
  items: CheckoutLead["items"];
  cartTotal: number;
  currency?: string | null;
}

/**
 * Email capture: back-in-stock requests and newsletter subscribers. Both are
 * lists of email addresses, readable only by server code.
 */
export interface ILeadRepository {
  /** Idempotent: a repeat request refreshes the existing row. */
  upsertBackInStock(input: { productId: string; variantId?: string | null; email: string; userId?: string | null }): Promise<void>;
  /** Re-subscribing clears a previous unsubscribe. */
  upsertNewsletter(input: { email: string; source: string }): Promise<void>;
  /** True when the token matched a subscriber. */
  unsubscribe(token: string): Promise<boolean>;
  pendingBackInStock(productId: string): Promise<{ id: string; email: string }[]>;
  createEnquiry(input: NewEnquiry): Promise<void>;
  /** Newest first. */
  listEnquiries(filter?: { status?: EnquiryStatus; limit?: number }): Promise<Enquiry[]>;
  setEnquiryStatus(id: string, status: EnquiryStatus): Promise<boolean>;

  /**
   * Save a checkout in progress, keyed by its browser token. A lead that has
   * already turned into an order is never overwritten.
   */
  upsertCheckoutLead(draft: CheckoutLeadDraft): Promise<void>;
  /** The checkout became an order: stop showing it as abandoned. */
  markCheckoutLeadConverted(token: string, orderNumber: string): Promise<void>;
  /** Newest activity first. */
  listCheckoutLeads(filter?: { status?: CheckoutLeadStatus; limit?: number }): Promise<CheckoutLead[]>;
  updateCheckoutLead(id: string, data: { status?: CheckoutLeadStatus; admin_notes?: string | null }): Promise<boolean>;
  countCheckoutLeads(status: CheckoutLeadStatus): Promise<number>;
  /** Newsletter list for staff, newest first. */
  listNewsletter(limit?: number): Promise<NewsletterSubscriber[]>;
}
