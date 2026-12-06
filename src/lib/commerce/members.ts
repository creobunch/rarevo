import type { Product, User } from "@/types/database";

/**
 * The members' collection: products tagged `members-only` can be seen by
 * everyone (they are the reason to join) but bought only by VIP members.
 * Staff tag a product in Admin > Products and mark a customer as a VIP in
 * Admin > Members. Admins count as members so they can test the flow.
 *
 * The tag, not a column, carries the rule, so the catalogue import, the
 * spreadsheet export and both database providers handle it without change.
 */
export const MEMBERS_ONLY_TAG = "members-only";

export function isMembersOnly(product: Pick<Product, "tags"> | null | undefined): boolean {
  return Boolean(product?.tags?.some((tag) => tag.trim().toLowerCase() === MEMBERS_ONLY_TAG));
}

export function isVipMember(user: Pick<User, "is_vip" | "role"> | null | undefined): boolean {
  if (!user) return false;
  return Boolean(user.is_vip) || user.role === "admin" || user.role === "super_admin";
}
