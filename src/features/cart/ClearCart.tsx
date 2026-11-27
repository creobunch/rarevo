"use client";

import { useEffect } from "react";
import { useCart } from "./CartContext";

/** Empties the bag once, on a receipt for a paid order (hosted-gateway return). */
export function ClearCart() {
  const { clearCart } = useCart();
  useEffect(() => {
    clearCart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}
