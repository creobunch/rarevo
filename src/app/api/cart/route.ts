import { NextRequest, NextResponse } from "next/server";
import { CartService } from "@/services/cart.service";
import { getSessionUserId } from "@/lib/auth/session";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { items = [], couponCode, shippingMethodId, contact } = body;

    // `userId` gates per-customer coupon limits, so it must come from the
    // session — accepting it from the body lets a caller reset their own limit.
    const userId = await getSessionUserId();

    // Contact details are the shopper's own, typed into checkout, and are used
    // only to quote a delivery promise that depends on who is ordering. The
    // same values are re-checked when the order is created, which is the
    // figure actually charged.
    const typedContact =
      contact && typeof contact === "object"
        ? {
            email: typeof contact.email === "string" ? contact.email.slice(0, 254) : null,
            phone: typeof contact.phone === "string" ? contact.phone.slice(0, 32) : null,
          }
        : undefined;

    const calculation = await CartService.calculateCart(
      items,
      couponCode,
      shippingMethodId,
      userId,
      typedContact
    );
    return NextResponse.json({ success: true, data: calculation });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "CALCULATE_CART_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}
