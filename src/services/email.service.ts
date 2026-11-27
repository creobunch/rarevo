import { Order, OrderStatus } from "@/types/database";
import { EmailFactory } from "@/lib/email/email.factory";
import { escapeHtml } from "@/lib/email/html";
import { formatPrice, getStoreDisplayName } from "@/lib/config/store.config";
import { RepositoryFactory } from "@/repositories/repository.factory";
import { absoluteUrl } from "@/lib/seo/site";

/**
 * Where an order's emails go: the guest's address, or the account's.
 * Null when neither exists, in which case nothing is sent.
 */
async function recipientFor(order: Order): Promise<string | null> {
  if (order.guest_email) return order.guest_email;
  if (!order.user_id) return null;
  return (await RepositoryFactory.getUserRepository().findByIdAsService(order.user_id))?.email ?? null;
}

const trackUrl = (order: Order) => absoluteUrl(`/track-order?order=${encodeURIComponent(order.order_number)}`);

function itemsTable(order: Order): string {
  if (!order.items?.length) return "";
  const rows = order.items
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.product_name_snapshot)}${
          item.attributes_snapshot && Object.keys(item.attributes_snapshot).length
            ? ` <small>(${escapeHtml(Object.values(item.attributes_snapshot).join(", "))})</small>`
            : ""
        }</td><td align="right">× ${item.quantity}</td></tr>`
    )
    .join("");
  return `<table cellpadding="4">${rows}</table>`;
}

export class EmailService {
  /**
   * Send Order Confirmation Email
   */
  static async sendOrderConfirmation(order: Order): Promise<boolean> {
    const to = await recipientFor(order);
    if (!to) return false;
    const customerName = escapeHtml(`${order.shipping_address.first_name} ${order.shipping_address.last_name}`.trim());

    return EmailFactory.getProvider().sendEmail({
      to,
      subject: `${getStoreDisplayName()} order confirmation - #${order.order_number}`,
      html: `
        <h1>Thank you for your order, ${customerName}!</h1>
        <p>Your order #${escapeHtml(order.order_number)} has been received.</p>
        ${itemsTable(order)}
        <p>Total: ${escapeHtml(formatPrice(Number(order.total_amount), order.currency, { plain: true }))}</p>
        <p><a href="${trackUrl(order)}">Track your order</a> any time with your order number and this email address. No account or password needed.</p>
      `,
    });
  }

  /**
   * Send Order Status Update
   */
  static async sendOrderStatusUpdate(order: Order, newStatus: OrderStatus): Promise<boolean> {
    const to = await recipientFor(order);
    if (!to) return false;

    return EmailFactory.getProvider().sendEmail({
      to,
      subject: `${getStoreDisplayName()} order update - #${order.order_number}`,
      html: `
        <h1>Order Status Updated</h1>
        <p>Your order #${escapeHtml(order.order_number)} is now: <strong>${escapeHtml(newStatus)}</strong></p>
        <p><a href="${trackUrl(order)}">Track your order</a></p>
      `,
    });
  }
}
