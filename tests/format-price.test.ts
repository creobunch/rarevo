import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { formatPrice, getCurrencyLabel } from "../src/lib/config/store.config";

const DIRHAM = String.fromCharCode(0x20c3);
const NBSP = String.fromCharCode(0xa0);
const saved = { ...process.env };

describe("formatPrice", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_DEFAULT_CURRENCY = "AED";
    process.env.NEXT_PUBLIC_DEFAULT_CURRENCY_SYMBOL = "AED";
    process.env.NEXT_PUBLIC_LOCALE = "en-AE";
  });
  afterEach(() => {
    process.env = { ...saved };
  });

  it("prints the dirham sign against the digits, even with the symbol still set to the code", () => {
    expect(formatPrice(1234.5)).toBe(`${DIRHAM}1,234.50`);
    expect(getCurrencyLabel()).toBe(DIRHAM);
  });

  it("keeps the minus sign in place", () => {
    expect(formatPrice(-3)).toBe(`-${DIRHAM}3.00`);
  });

  it("prints the ISO code for plain surfaces such as email", () => {
    expect(formatPrice(99, "AED", { plain: true })).toBe(`AED${NBSP}99.00`);
  });

  it("leaves other currencies to Intl", () => {
    expect(formatPrice(5, "INR")).toBe(new Intl.NumberFormat("en-AE", { style: "currency", currency: "INR" }).format(5));
  });

  it("uses a configured symbol for the store currency only", () => {
    process.env.NEXT_PUBLIC_DEFAULT_CURRENCY_SYMBOL = "Dhs";
    expect(formatPrice(10)).toBe(`Dhs${NBSP}10.00`);
    expect(formatPrice(10, "INR")).not.toContain("Dhs");
  });
});
