import { ICartRepository } from "../interfaces/cart.repository.interface";
import { Cart, CartItem } from "../../types/database";
import { execute, newId, query, queryOne, toDbDate, transaction, type Queryable } from "../../lib/db/mysql";
import { loadProductsById, mapVariantRow } from "./product-rows";

// Guest carts are keyed by an unguessable guest_token; carts expire after 30 days.
const CART_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

async function withItems(cart: Record<string, any> | null, db?: Queryable): Promise<Cart | null> {
  if (!cart) return null;
  const items = await query<CartItem>("SELECT * FROM cart_items WHERE cart_id = ? ORDER BY created_at ASC", [cart.id], db);
  const products = await loadProductsById(items.map((i) => i.product_id), db);
  const variantIds = items.map((i) => i.variant_id).filter(Boolean) as string[];
  const variants = variantIds.length
    ? new Map((await query("SELECT * FROM product_variants WHERE id IN (?)", [variantIds], db)).map((v) => [v.id as string, mapVariantRow(v)]))
    : new Map();
  return {
    ...(cart as Cart),
    items: items.map((item) => ({
      ...item,
      product: products.get(item.product_id),
      variant: item.variant_id ? variants.get(item.variant_id) : undefined,
    })),
  };
}

async function touch(cartId: string, db?: Queryable): Promise<void> {
  await execute("UPDATE carts SET updated_at = UTC_TIMESTAMP(3) WHERE id = ?", [cartId], db);
}

export class MySqlCartRepository implements ICartRepository {
  async findById(id: string): Promise<Cart | null> {
    return withItems(await queryOne("SELECT * FROM carts WHERE id = ?", [id]));
  }

  async findByUserId(userId: string): Promise<Cart | null> {
    return withItems(await queryOne("SELECT * FROM carts WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1", [userId]));
  }

  async findByGuestToken(token: string): Promise<Cart | null> {
    return withItems(await queryOne("SELECT * FROM carts WHERE guest_token = ? LIMIT 1", [token]));
  }

  async createCart(data: { userId?: string; guestToken?: string }, db?: Queryable): Promise<Cart> {
    const id = newId();
    await execute(
      "INSERT INTO carts (id, user_id, guest_token, expires_at) VALUES (?, ?, ?, ?)",
      [id, data.userId || null, data.guestToken || null, toDbDate(new Date(Date.now() + CART_LIFETIME_MS))],
      db
    );
    const cart = await queryOne("SELECT * FROM carts WHERE id = ?", [id], db);
    if (!cart) throw new Error("Failed to create cart");
    return { ...(cart as Cart), items: [] };
  }

  async addItem(cartId: string, item: Omit<CartItem, "id" | "cart_id" | "created_at" | "updated_at">): Promise<CartItem> {
    const id = newId();
    await execute(
      "INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?, ?)",
      [id, cartId, item.product_id, item.variant_id || null, item.quantity]
    );
    await touch(cartId);
    const created = await queryOne<CartItem>("SELECT * FROM cart_items WHERE id = ?", [id]);
    if (!created) throw new Error("Failed to add item to cart");
    return created;
  }

  async updateItemQuantity(itemId: string, quantity: number): Promise<CartItem> {
    const result = await execute("UPDATE cart_items SET quantity = ? WHERE id = ?", [quantity, itemId]);
    const item = await queryOne<CartItem>("SELECT * FROM cart_items WHERE id = ?", [itemId]);
    if (result.affectedRows === 0 || !item) throw new Error("Failed to update cart item");
    await touch(item.cart_id);
    return item;
  }

  async removeItem(itemId: string): Promise<void> {
    const item = await queryOne<CartItem>("SELECT cart_id FROM cart_items WHERE id = ?", [itemId]);
    await execute("DELETE FROM cart_items WHERE id = ?", [itemId]);
    if (item?.cart_id) await touch(item.cart_id);
  }

  async clearCart(cartId: string): Promise<void> {
    await execute("DELETE FROM cart_items WHERE cart_id = ?", [cartId]);
    await touch(cartId);
  }

  /** Move a guest cart into the user's cart on login, summing duplicate lines. */
  async mergeGuestCartToUser(guestToken: string, userId: string): Promise<Cart> {
    await transaction(async (conn) => {
      const guest = await queryOne<Cart>("SELECT * FROM carts WHERE guest_token = ? FOR UPDATE", [guestToken], conn);
      let userCart = await queryOne<Cart>(
        "SELECT * FROM carts WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1 FOR UPDATE", [userId], conn
      );
      if (!userCart) userCart = await this.createCart({ userId }, conn);
      if (!guest || guest.id === userCart.id) return;

      const guestItems = await query<CartItem>("SELECT * FROM cart_items WHERE cart_id = ?", [guest.id], conn);
      for (const item of guestItems) {
        const existing = await queryOne<CartItem>(
          "SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ? AND variant_id <=> ?",
          [userCart.id, item.product_id, item.variant_id ?? null],
          conn
        );
        if (existing) {
          await execute("UPDATE cart_items SET quantity = quantity + ? WHERE id = ?", [item.quantity, existing.id], conn);
        } else {
          await execute(
            "INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity) VALUES (?, ?, ?, ?, ?)",
            [newId(), userCart.id, item.product_id, item.variant_id ?? null, item.quantity],
            conn
          );
        }
      }
      await execute("DELETE FROM carts WHERE id = ?", [guest.id], conn);
      await touch(userCart.id, conn);
    });
    return (await this.findByUserId(userId)) as Cart;
  }
}
