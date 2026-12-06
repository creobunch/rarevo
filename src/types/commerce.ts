import { Address, Coupon, Order, Product, ProductVariant } from "./database";

export interface ProductFilterParams {
  /**
   * Catalog reads default to published products only. Admin screens pass
   * "all" to include drafts and archived items.
   *
   * This filter is load-bearing: catalog queries run through the service-role
   * client to keep ISR pages cacheable, so the "Public can view active
   * products" RLS policy does not apply to them.
   */
  status?: "active" | "draft" | "archived" | "out_of_stock" | "all";
  /** A category, including the products of every category under it. */
  categorySlug?: string;
  /**
   * Any of these categories, each including every category under it.
   * Combines with `categorySlug` by AND.
   */
  categorySlugs?: string[];
  searchQuery?: string;
  minPrice?: number;
  maxPrice?: number;
  /** Price inside any of these ranges, bounds inclusive. */
  priceRanges?: PriceRange[];
  brand?: string;
  /** Any of these brands. Combines with `brand` by AND. */
  brands?: string[];
  inStockOnly?: boolean;
  featuredOnly?: boolean;
  /** Fragrance families (metadata.fragrance.families); any of them matches. */
  families?: string[];
  /** Concentrations (metadata.specifications.Concentration); any matches. */
  concentrations?: string[];
  /** Bottle sizes (metadata.specifications.Size); any matches. */
  sizes?: string[];
  /** Concern tags, e.g. "Acne & Blemishes"; a product carrying any of them matches. */
  concerns?: string[];
  sortBy?: "price_asc" | "price_desc" | "newest" | "featured" | "name_asc" | "name_desc" | "bestselling";
  page?: number;
  limit?: number;
}

/** A price band. An absent bound is open-ended. */
export interface PriceRange {
  min?: number;
  max?: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CartCalculationResult {
  items: {
    productId: string;
    variantId?: string | null;
    name: string;
    sku: string;
    image?: string | null;
    unitPrice: number;
    /** Pre-discount list price (compare-at), when the merchant set one. */
    listPrice?: number | null;
    quantity: number;
    totalPrice: number;
    attributes?: Record<string, string>;
    inStock: boolean;
    availableStock: number;
  }[];
  subtotal: number;
  /**
   * Subtotal at list prices, so the cart can show what the shopper saved
   * against the marked price before any coupon is applied.
   */
  listSubtotal: number;
  discount: {
    code?: string;
    amount: number;
  };
  shipping: {
    methodId?: string;
    title: string;
    amount: number;
    /** True when nothing is charged for delivery on this basket. */
    isFree?: boolean;
    /**
     * Why delivery is free, so the storefront can name the promise that
     * applied: the basket threshold, a first-order welcome offer, or a method
     * that never charges.
     */
    freeReason?: "threshold" | "first_order" | "no_charge" | null;
  };
  /**
   * Shipping options as configured on the server. The storefront must render
   * these rather than a hard-coded list, otherwise the rate shown to the
   * customer can differ from the rate actually charged.
   */
  availableShippingMethods: {
    id: string;
    name: string;
    rate: number;
    free_threshold?: number;
    estimated_days?: string;
  }[];
  tax: {
    rate: number;
    amount: number;
    isInclusive: boolean;
  };
  total: number;
  currency: string;
  isValid: boolean;
  validationErrors: string[];
  /**
   * Lines that could not be priced at all (sold out, unpublished, variant
   * deleted). They are left out of `items`, so the client removes them from
   * the bag and tells the shopper why.
   */
  unavailableItems: { productId: string; variantId: string | null; reason: string }[];
}

export interface CheckoutInput {
  guestEmail?: string;
  guestPhone?: string;
  shippingAddress: Omit<Address, "id" | "user_id" | "is_default" | "created_at" | "updated_at">;
  billingAddress: Omit<Address, "id" | "user_id" | "is_default" | "created_at" | "updated_at">;
  shippingMethodId: string;
  couponCode?: string;
  paymentProvider: "razorpay" | "stripe" | "paypal" | "cod" | "mock";
  customerNotes?: string;
  cartItems: {
    productId: string;
    variantId?: string | null;
    quantity: number;
  }[];
}

export interface OrderCreationResult {
  order: Order;
  paymentInitializationData: any;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T | null;
  error?: {
    code: string;
    message: string;
    details?: any;
  } | null;
}

/** A shipping method as configured by the merchant, resolved on the server. */
export interface DeliveryOption {
  id: string;
  name: string;
  rate: number;
  estimated_days?: string;
  free_threshold?: number;
}
