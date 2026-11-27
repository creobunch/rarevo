import { cookies } from "next/headers";
import { RepositoryFactory } from "@/repositories/repository.factory";
import { signToken, verifyToken } from "@/lib/security/signed-token";
import { EmailFactory } from "@/lib/email/email.factory";
import { escapeHtml } from "@/lib/email/html";
import { getStoreDisplayName } from "@/lib/config/store.config";
import { absoluteUrl } from "@/lib/seo/site";

/**
 * Getting guest orders into an account, without letting anyone claim
 * someone else's.
 *
 * Accounts are created without proving the email address, so "same email"
 * alone can never be enough: anyone could register with a customer's address
 * and read their delivery details. Two proofs are accepted instead:
 *
 * 1. This browser placed the order. Checkout drops a signed, httpOnly cookie
 *    listing the guest orders it created; signing up or signing in from the
 *    same browser attaches them. This is the "I just ordered, now I'll make an
 *    account" path, with nothing to type but a password.
 * 2. The customer controls the inbox. A signed-in customer can ask for a link,
 *    which is emailed to the account address; opening it attaches every guest
 *    order placed with that address, from any device, at any time.
 */

const COOKIE = "guest_orders";
const COOKIE_DAYS = 30;
const MAX_REMEMBERED = 10;
const LINK_HOURS = 24;

async function rememberedOrderIds(): Promise<string[]> {
  const payload = verifyToken<{ ids: unknown }>("guest-orders", (await cookies()).get(COOKIE)?.value);
  return Array.isArray(payload?.ids) ? payload.ids.filter((id): id is string => typeof id === "string") : [];
}

export class OrderClaimService {
  /** Called right after a guest order is created. */
  static async rememberGuestOrder(orderId: string): Promise<void> {
    const ids = [orderId, ...(await rememberedOrderIds()).filter((id) => id !== orderId)].slice(0, MAX_REMEMBERED);
    (await cookies()).set(COOKIE, signToken("guest-orders", { ids }, COOKIE_DAYS * 86400), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_DAYS * 86400,
    });
  }

  /** Attach the guest orders this browser placed. Safe to call on every sign-in. */
  static async claimBrowserOrders(userId: string): Promise<number> {
    const ids = await rememberedOrderIds();
    if (ids.length === 0) return 0;
    try {
      const attached = await RepositoryFactory.getOrderRepository().attachGuestOrders(ids, userId);
      try {
        (await cookies()).delete(COOKIE);
      } catch {
        // Server Components can't write cookies. Harmless: attaching is
        // idempotent and the cookie expires on its own.
      }
      return attached;
    } catch (error) {
      console.error("[order-claim] could not attach browser orders:", error);
      return 0;
    }
  }

  /**
   * Email the account holder a link that attaches guest orders placed with
   * their address. Always "sent" from the caller's point of view, so the
   * response never reveals whether such orders exist.
   */
  static async sendLinkEmail(userId: string): Promise<void> {
    const user = await RepositoryFactory.getUserRepository().findById(userId);
    if (!user?.email) return;
    const token = signToken("link-guest-orders", { u: user.id, e: user.email.toLowerCase() }, LINK_HOURS * 3600);
    const link = absoluteUrl(`/api/account/orders/link?token=${encodeURIComponent(token)}`);
    const store = getStoreDisplayName();
    await EmailFactory.getProvider().sendEmail({
      to: user.email,
      subject: `Add your earlier ${store} orders to your account`,
      html: `<p>Hello ${escapeHtml(user.name || "there")},</p>
<p>Open this link while signed in to add any orders you placed as a guest with this email address to your ${escapeHtml(store)} account:</p>
<p><a href="${link}">Add my orders</a></p>
<p>The link works for ${LINK_HOURS} hours. If you didn't ask for this, you can ignore this email.</p>`,
    });
  }

  /**
   * Apply an emailed link. The signed-in user must be the account the link
   * was issued to, and the account email must not have changed since.
   */
  static async confirmLink(token: string, sessionUserId: string): Promise<number | null> {
    const payload = verifyToken<{ u: string; e: string }>("link-guest-orders", token);
    if (!payload || payload.u !== sessionUserId) return null;
    const user = await RepositoryFactory.getUserRepository().findById(sessionUserId);
    if (!user?.email || user.email.toLowerCase() !== payload.e) return null;
    return RepositoryFactory.getOrderRepository().attachGuestOrdersByEmail(payload.e, sessionUserId);
  }
}
