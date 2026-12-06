import { afterEach, describe, expect, it } from "vitest";
import { isMembersOnly, isVipMember } from "@/lib/commerce/members";
import { formatPrice } from "@/lib/config/store.config";

describe("members' collection", () => {
  it("recognises the members-only tag in any case", () => {
    expect(isMembersOnly({ tags: ["armchair", "Members-Only"] })).toBe(true);
    expect(isMembersOnly({ tags: ["armchair"] })).toBe(false);
    expect(isMembersOnly(null)).toBe(false);
  });

  it("lets VIPs and admins buy, and nobody else", () => {
    expect(isVipMember({ is_vip: true, role: "customer" })).toBe(true);
    expect(isVipMember({ is_vip: false, role: "admin" })).toBe(true);
    expect(isVipMember({ is_vip: false, role: "customer" })).toBe(false);
    expect(isVipMember(null)).toBe(false);
  });
});

describe("whole-amount prices", () => {
  afterEach(() => {
    delete process.env.NEXT_PUBLIC_PRICE_TRIM_ZERO_DECIMALS;
  });

  it("drops .00 only when asked, and keeps real decimals", () => {
    process.env.NEXT_PUBLIC_PRICE_TRIM_ZERO_DECIMALS = "true";
    expect(formatPrice(148000, "INR")).not.toContain(".00");
    expect(formatPrice(99.5, "INR")).toContain(".50");
    delete process.env.NEXT_PUBLIC_PRICE_TRIM_ZERO_DECIMALS;
    expect(formatPrice(148000, "INR")).toContain(".00");
  });
});
