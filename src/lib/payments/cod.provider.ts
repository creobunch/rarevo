import {
  CreatePaymentParams,
  PaymentInitResult,
  PaymentProvider,
  PaymentRefundResult,
  PaymentVerificationResult,
  RefundPaymentParams,
  WebhookResult,
} from "./payment-provider.interface";

/**
 * Cash on delivery.
 *
 * Not a gateway: nothing is authorised, captured or verified online, so the
 * only honest thing this provider can report is "money is owed and will be
 * collected at the door". The payment record stays `pending` until staff mark
 * it paid in the admin after the courier hands over the cash.
 *
 * Two rules keep this safe:
 *
 * 1. `verifyPayment` never returns success. There is no signature to check, so
 *    a provider that said "captured" would let anyone mark an unpaid order as
 *    paid by calling the verify endpoint.
 * 2. Refunds are not automated. Cash that was collected by hand is returned by
 *    hand, and the admin records it against the order.
 *
 * It is the default where card gateways are not live yet, and it remains the
 * most-used method in much of the Gulf and South Asia regardless.
 */
export class CashOnDeliveryProvider implements PaymentProvider {
  readonly name = "cod";

  async createPayment(params: CreatePaymentParams): Promise<PaymentInitResult> {
    return {
      provider: this.name,
      // Deterministic and tied to the order, so a retry cannot create a second
      // reference for the same money.
      providerOrderId: `cod_${params.order.order_number}`,
      amount: params.amount,
      currency: params.currency,
      clientPayload: {
        method: "cod",
        collectOnDelivery: true,
        amountDue: params.amount,
        currency: params.currency,
        orderNumber: params.order.order_number,
      },
    };
  }

  async verifyPayment(_params: unknown): Promise<PaymentVerificationResult> {
    return {
      isSuccessful: false,
      transactionId: "",
      status: "pending",
      error:
        "Cash on delivery is collected when the order is handed over. There is nothing to verify online.",
    };
  }

  async refundPayment(params: RefundPaymentParams): Promise<PaymentRefundResult> {
    return {
      isSuccessful: false,
      refundId: "",
      amount: params.amount,
      status: "manual_refund_required",
    };
  }

  async handleWebhook(): Promise<WebhookResult> {
    return {
      isHandled: false,
      eventType: "cod.not_applicable",
      rawPayload: {},
    };
  }
}
