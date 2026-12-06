import { z } from "zod";
import { RepositoryFactory } from "@/repositories/repository.factory";
import { EmailFactory } from "@/lib/email/email.factory";
import { escapeHtml } from "@/lib/email/html";
import { getStoreDisplayName } from "@/lib/config/store.config";
import { absoluteUrl, getStoreContact } from "@/lib/seo/site";
import type { EnquiryStatus, EnquiryType } from "@/types/database";

/**
 * Email capture: back-in-stock alerts and newsletter sign-ups.
 *
 * Both tables are email lists, readable only by server code (see
 * LeadRepository). Writes happen here after validation, and after the calling
 * route has rate-limited the request.
 */

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  // Longer than any real address; a cap stops an oversized body reaching the DB.
  .max(254);

export const backInStockSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  email: emailSchema,
});

export const newsletterSchema = z.object({
  email: emailSchema,
  source: z.string().trim().max(60).optional(),
});

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

export const enquirySchema = z.object({
  type: z.enum(["contact", "product_request", "stock", "wholesale", "visit", "membership"]),
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: emailSchema,
  phone: optionalText(40),
  company: optionalText(160),
  productId: z.string().uuid().optional().nullable(),
  productName: optionalText(255),
  quantity: z.coerce.number().int().min(1).max(100000).optional().nullable(),
  message: optionalText(4000),
  /** Private showroom visit: preferred day (YYYY-MM-DD, today or later) and time slot. */
  visitDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date")
    .optional()
    .nullable()
    .transform((value) => value || null),
  visitTime: optionalText(40),
}).superRefine((data, ctx) => {
  if (data.type !== "visit") return;
  if (!data.visitDate) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["visitDate"], message: "Choose a date for your visit" });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (data.visitDate < today) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["visitDate"], message: "Choose a date from today onwards" });
  if (!data.phone) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["phone"], message: "Enter a phone number so we can confirm your visit" });
});

const ENQUIRY_LABEL: Record<EnquiryType, string> = {
  contact: "Contact form",
  product_request: "Product request",
  stock: "Out-of-stock enquiry",
  wholesale: "Wholesale enquiry",
  visit: "Private showroom visit request",
  membership: "VIP membership request",
};

export class LeadCaptureService {
  /**
   * Register interest in an out-of-stock product.
   *
   * Idempotent: signing up twice refreshes the existing row rather than
   * erroring, because "you are already on the list" is not a useful thing to
   * tell someone who just wants to be told when the item returns.
   */
  static async requestBackInStock(input: unknown, userId?: string): Promise<void> {
    const { productId, variantId, email } = backInStockSchema.parse(input);

    // Only accept requests for a live product, so the table cannot be used to
    // enumerate product ids.
    const product = await RepositoryFactory.getProductRepository().findById(productId);
    if (!product || product.status !== "active") {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    await RepositoryFactory.getLeadRepository().upsertBackInStock({
      productId,
      variantId: variantId || null,
      email,
      userId: userId || null,
    });
  }

  /**
   * Newsletter opt-in. Re-subscribing clears a previous unsubscribe, which is
   * what a customer expects when they deliberately sign up again.
   */
  static async subscribeToNewsletter(input: unknown): Promise<void> {
    const { email, source } = newsletterSchema.parse(input);
    await RepositoryFactory.getLeadRepository().upsertNewsletter({ email, source: source || "storefront" });
  }

  /** Honour an unsubscribe link. The token is the only credential needed. */
  static async unsubscribe(token: string): Promise<boolean> {
    if (!z.string().uuid().safeParse(token).success) return false;
    return RepositoryFactory.getLeadRepository().unsubscribe(token);
  }

  /** Everyone waiting on a product, for the admin restock flow. Admin callers only. */
  static async getPendingBackInStock(productId: string): Promise<{ email: string; id: string }[]> {
    return RepositoryFactory.getLeadRepository().pendingBackInStock(productId);
  }

  /**
   * Save a customer enquiry, then tell staff.
   *
   * The row is the record; the email is a courtesy. A failed notification is
   * logged and swallowed so the customer's message is never lost to an SMTP
   * outage. Sales-type enquiries go to the sales inbox, the rest to the
   * general one.
   */
  static async submitEnquiry(input: unknown): Promise<void> {
    const data = enquirySchema.parse(input);

    // A product id must name a real product; its name is taken from the
    // catalog rather than trusted from the form.
    let productName = data.productName;
    let productSlug: string | null = null;
    if (data.productId) {
      const product = await RepositoryFactory.getProductRepository().findById(data.productId);
      if (!product || product.status === "draft") throw new Error("PRODUCT_NOT_FOUND");
      productName = product.name;
      productSlug = product.slug;
    }
    if (data.type === "product_request" && !productName) throw new Error("PRODUCT_NAME_REQUIRED");

    await RepositoryFactory.getLeadRepository().createEnquiry({
      type: data.type,
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      product_id: data.productId || null,
      product_name: productName,
      quantity: data.quantity ?? null,
      message: data.message,
      visit_date: data.type === "visit" ? data.visitDate : null,
      visit_time: data.type === "visit" ? data.visitTime : null,
    });

    const contact = getStoreContact();
    const to = data.type === "contact" ? contact.email : contact.salesEmail;
    if (!to) return;
    const rows: [string, string | number | null | undefined][] = [
      ["Name", data.name],
      ["Email", data.email],
      ["Phone", data.phone],
      ["Company", data.company],
      ["Product", productName],
      ["Product page", productSlug ? absoluteUrl(`/products/${productSlug}`) : null],
      ["Quantity", data.quantity],
      ["Preferred visit date", data.type === "visit" ? data.visitDate : null],
      ["Preferred time", data.type === "visit" ? data.visitTime : null],
      ["Message", data.message],
    ];
    try {
      await EmailFactory.getProvider().sendEmail({
        to,
        subject: `${getStoreDisplayName()} - ${ENQUIRY_LABEL[data.type]} from ${data.name}`,
        html: `<h2>${ENQUIRY_LABEL[data.type]}</h2><table>${rows
          .filter(([, value]) => value !== null && value !== undefined && value !== "")
          .map(([label, value]) => `<tr><th align="left">${label}</th><td>${escapeHtml(String(value))}</td></tr>`)
          .join("")}</table><p>Reply to the customer directly at ${escapeHtml(data.email)}.</p>`,
      });
    } catch (error) {
      console.error("[enquiry] staff notification failed:", error);
    }
  }

  /** Newsletter list. Admin callers only. */
  static async listNewsletter() {
    return RepositoryFactory.getLeadRepository().listNewsletter();
  }

  /** The staff inbox. Admin callers only. */
  static async listEnquiries(status?: EnquiryStatus) {
    return RepositoryFactory.getLeadRepository().listEnquiries({ status });
  }

  static async setEnquiryStatus(id: string, status: EnquiryStatus): Promise<boolean> {
    if (!z.string().uuid().safeParse(id).success) return false;
    if (!["new", "in_progress", "closed"].includes(status)) return false;
    return RepositoryFactory.getLeadRepository().setEnquiryStatus(id, status);
  }
}
