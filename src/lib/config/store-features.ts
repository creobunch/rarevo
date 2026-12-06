/**
 * Which optional storefront features are switched on.
 *
 * Defaults are permissive on purpose. A settings row that is missing or fails
 * to load should leave the shop working, not silently switch features off.
 *
 * (In the full app this lives in a React context file; it is plain data here so
 * the backend has no UI dependency. Your frontend can import it from here.)
 */
export interface StoreFeatures {
  guestCheckout: boolean;
  wishlist: boolean;
  reviews: boolean;
}

export const DEFAULT_STORE_FEATURES: StoreFeatures = {
  guestCheckout: true,
  wishlist: true,
  reviews: false,
};
