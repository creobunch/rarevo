import { z } from "zod";
import { RepositoryFactory } from "@/repositories/repository.factory";
import { CartService } from "./cart.service";
import type { CheckoutLead, CheckoutLeadItem, CheckoutLeadStatus } from "@/types/database";

/**
 * Abandoned-checkout capture.
 *
 * The checkout form saves what the shopper has typed (debounced) under a
 * random token the browser keeps for that checkout. Nothing has to be
 * complete: a first name and a phone number is already worth a call. When the
 * order is placed the same token marks the lead converted, so staff only see
 * checkouts that genuinely stalled.
 *
 * Trust: every text field is length-capped, and the bag is re-priced from the
 * catalog here, so the admin list never shows a product name or price the
 * browser made up.
 */

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((value) => value || null);

export const checkoutLeadSchema = z.object({
  token: z.string().uuid(),
  email: text(254),
  phone: text(40),
  firstName: text(80),
  lastName: text(80),
  address1: text(255),
  address2: text(255),
  city: text(120),
  state: text(120),
  postalCode: text(20),
  country: text(80),
  cartItems: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(99),
      })
    )
    .max(50)
    .default([]),
});

export const LEAD_STATUSES: CheckoutLeadStatus[] = ["open", "contacted", "converted", "dismissed"];

export class CheckoutLeadService {
  /**
   * Save (or refresh) a checkout in progress. Returns false when there is
   * nothing worth keeping yet: no name, phone or email.
   */
  static async saveDraft(input: unknown, userId?: string): Promise<boolean> {
    const data = checkoutLeadSchema.parse(input);
    const name = [data.firstName, data.lastName].filter(Boolean).join(" ").trim() || null;

    let email = data.email;
    let accountName: string | null = null;
    if (userId) {
      const account = await RepositoryFactory.getUserRepository().findById(userId);
      email ||= account?.email ?? null;
      accountName = account?.name ?? null;
    }
    if (!name && !email && !data.phone && !accountName) return false;

    let items: CheckoutLeadItem[] = [];
    let cartTotal = 0;
    let currency: string | null = null;
    if (data.cartItems.length) {
      try {
        const cart = await CartService.calculateCart(data.cartItems, undefined, undefined, userId);
        items = cart.items.map((item) => ({
          productId: item.productId,
          variantId: item.variantId ?? null,
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          image: item.image ?? null,
          attributes: item.attributes,
        }));
        cartTotal = cart.subtotal;
        currency = cart.currency;
      } catch (error) {
        // A product removed since it was bagged must not lose the contact details.
        console.error("[checkout-lead] could not price the bag:", error);
      }
    }

    await RepositoryFactory.getLeadRepository().upsertCheckoutLead({
      token: data.token,
      userId: userId ?? null,
      name: name || accountName,
      email,
      phone: data.phone,
      address: {
        address_1: data.address1 ?? undefined,
        address_2: data.address2 ?? undefined,
        city: data.city ?? undefined,
        state: data.state ?? undefined,
        postal_code: data.postalCode ?? undefined,
        country: data.country ?? undefined,
      },
      items,
      cartTotal,
      currency,
    });
    return true;
  }

  /** Best-effort: an order must never fail because its lead could not be closed. */
  static async markConverted(token: unknown, orderNumber: string): Promise<void> {
    if (!z.string().uuid().safeParse(token).success) return;
    try {
      await RepositoryFactory.getLeadRepository().markCheckoutLeadConverted(token as string, orderNumber);
    } catch (error) {
      console.error("[checkout-lead] could not mark converted:", error);
    }
  }

  /** Admin callers only. */
  static async list(status?: CheckoutLeadStatus): Promise<CheckoutLead[]> {
    return RepositoryFactory.getLeadRepository().listCheckoutLeads({ status });
  }

  static async countOpen(): Promise<number> {
    try {
      return await RepositoryFactory.getLeadRepository().countCheckoutLeads("open");
    } catch {
      return 0;
    }
  }

  static async update(id: string, data: { status?: unknown; adminNotes?: unknown }): Promise<boolean> {
    if (!z.string().uuid().safeParse(id).success) return false;
    const patch: { status?: CheckoutLeadStatus; admin_notes?: string | null } = {};
    if (data.status !== undefined) {
      if (!LEAD_STATUSES.includes(data.status as CheckoutLeadStatus)) return false;
      patch.status = data.status as CheckoutLeadStatus;
    }
    if (data.adminNotes !== undefined) {
      patch.admin_notes = typeof data.adminNotes === "string" ? data.adminNotes.trim().slice(0, 2000) || null : null;
    }
    return RepositoryFactory.getLeadRepository().updateCheckoutLead(id, patch);
  }
}
