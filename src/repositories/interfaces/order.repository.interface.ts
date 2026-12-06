import { Order, OrderItem, OrderStatusHistory, Payment, Refund, OrderStatus } from "../../types/database";

export interface IOrderRepository {
  findById(id: string): Promise<Order | null>;
  findByOrderNumber(orderNumber: string): Promise<Order | null>;
  findByUserId(userId: string): Promise<Order[]>;
  findAllAdmin(status?: string, search?: string): Promise<Order[]>;
  createOrder(order: Omit<Order, "id" | "created_at" | "updated_at" | "items" | "payments" | "history">, items: Omit<OrderItem, "id" | "order_id" | "created_at">[]): Promise<Order>;
  updateOrderStatus(orderId: string, status: OrderStatus, notes?: string, changedBy?: string): Promise<void>;
  addPayment(payment: Omit<Payment, "id" | "created_at" | "updated_at">): Promise<Payment>;
  updatePaymentStatus(paymentId: string, status: string, providerOrderId?: string, transactionId?: string): Promise<void>;
  createRefund(refund: Omit<Refund, "id" | "created_at">): Promise<Refund>;
  getOrderPayments(orderId: string): Promise<Payment[]>;
  /** Record a gateway event once; false when it was already processed. */
  recordProcessedWebhook(provider: string, eventId: string, eventType: string, payload: unknown): Promise<boolean>;
  /**
   * Give guest orders to an account. Only orders with no owner move, so an
   * order that already belongs to someone can never be taken over.
   * Returns how many were attached.
   */
  attachGuestOrders(orderIds: string[], userId: string): Promise<number>;
  /**
   * Has this shopper ordered before?
   *
   * Used by welcome offers ("first order ships free"), so it must match on
   * every identity an order can carry: the account, the guest email, or the
   * guest phone. Any one of them hitting a prior order means this is not a
   * first order.
   */
  hasPreviousOrder(identity: { userId?: string | null; email?: string | null; phone?: string | null }): Promise<boolean>;
  /** Attach every guest order placed with this email (the caller proved it owns the inbox). */
  attachGuestOrdersByEmail(email: string, userId: string): Promise<number>;
}
