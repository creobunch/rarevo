/**
 * Store-level configuration for the reusable template.
 *
 * Everything here is client-configurable via environment variables so that the
 * MASTER repository stays generic (see AGENTS.md sections 1, 9 and 25).
 * Never hard-code a client's name, domain, colours or currency in this file —
 * change the environment, not the template.
 */

const FALLBACK_STORE_NAME = "Your Store";
const FALLBACK_CHECKOUT_COLOR = "#0f172a";
const FALLBACK_CURRENCY = "AED";
const FALLBACK_CURRENCY_SYMBOL = "AED";
const FALLBACK_ORDER_PREFIX = "ORD";

/** Public storefront / gateway display name. */
export function getStoreDisplayName(): string {
  return process.env.NEXT_PUBLIC_STORE_NAME?.trim() || FALLBACK_STORE_NAME;
}

/** Short tagline rendered under the wordmark. Optional by design. */
export function getStoreTagline(): string | undefined {
  return process.env.NEXT_PUBLIC_STORE_TAGLINE?.trim() || undefined;
}

/** Accent colour handed to hosted payment gateway widgets. */
export function getCheckoutThemeColor(): string {
  return process.env.NEXT_PUBLIC_BRAND_PRIMARY_COLOR?.trim() || FALLBACK_CHECKOUT_COLOR;
}

/** ISO 4217 currency code used for order and payment records. */
export function getDefaultCurrency(): string {
  return (process.env.NEXT_PUBLIC_DEFAULT_CURRENCY?.trim() || FALLBACK_CURRENCY).toUpperCase();
}

/**
 * Currency signs newer than the Unicode data browsers ship. `Intl` still
 * prints the ISO code for these, so the sign is substituted after formatting.
 * The glyphs need a web font until operating systems carry them: see the
 * `@font-face` rules in `globals.css`.
 */
const NEW_CURRENCY_SIGNS: Record<string, string> = {
  AED: String.fromCharCode(0x20c3), // UAE DIRHAM SIGN, Unicode 18.0
};

/**
 * The sign to print for a currency in place of what `Intl` would print, or
 * undefined to keep `Intl`'s own symbol. The configured symbol applies to the
 * store's currency only; a "symbol" equal to the ISO code is no symbol at all,
 * so a store still configured with "AED" picks up the dirham sign.
 */
function currencySignOverride(currency: string): string | undefined {
  const code = currency.toUpperCase();
  const configured = process.env.NEXT_PUBLIC_DEFAULT_CURRENCY_SYMBOL?.trim();
  if (code === getDefaultCurrency() && configured && configured.toUpperCase() !== code) return configured;
  return NEW_CURRENCY_SIGNS[code];
}

/** Symbol used when formatting prices for display. */
export function getCurrencySymbol(): string {
  return (
    currencySignOverride(getDefaultCurrency()) ||
    process.env.NEXT_PUBLIC_DEFAULT_CURRENCY_SYMBOL?.trim() ||
    FALLBACK_CURRENCY_SYMBOL
  );
}

/**
 * Currency marker for form field labels, e.g. "Selling Price (AED)".
 *
 * Labels must never hard-code a symbol: the same form ships to every client,
 * and the currency is environment-driven.
 */
export function getCurrencyLabel(): string {
  return getCurrencySymbol() || getDefaultCurrency();
}

/** Prefix applied to generated human-readable order numbers. */
export function getOrderNumberPrefix(): string {
  const raw = process.env.ORDER_NUMBER_PREFIX?.trim() || FALLBACK_ORDER_PREFIX;
  // Keep the prefix URL- and receipt-safe.
  return raw.replace(/[^A-Za-z0-9]/g, "").toUpperCase() || FALLBACK_ORDER_PREFIX;
}

/** Canonical site origin, used for metadata and absolute links. */
export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000";
}

/**
 * IANA time zone the store operates in, e.g. "Asia/Dubai".
 *
 * Calendar logic such as the dispatch cutoff must not depend on the runtime's
 * own zone: the server usually runs in UTC while the shopper's browser does
 * not, and the two would disagree on "today". An unset or unrecognised value
 * falls back to UTC so server and browser still agree with each other.
 */
export function getStoreTimeZone(): string {
  const zone = process.env.NEXT_PUBLIC_STORE_TIMEZONE?.trim();
  if (!zone) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return zone;
  } catch {
    return "UTC";
  }
}

/**
 * Demo mode is opt-in. It exists for previews and design review only and must
 * never be inferred from missing production credentials (AGENTS.md 5 and 6).
 */
export function isDemoMode(): boolean {
  return process.env.APP_MODE === "demo";
}

/**
 * Format a monetary amount for display using the configured currency.
 *
 * The currency marker is the store's symbol (for AED, the dirham sign) unless
 * `plain` is set. Email and other surfaces that cannot load the site's web
 * fonts pass `plain` and get the ISO code, which every client can render.
 * Falls back to a symbol-prefixed fixed-decimal string when Intl is
 * unavailable or the currency code is not recognised.
 */
export function formatPrice(
  amount: number,
  currency: string = getDefaultCurrency(),
  { plain = false }: { plain?: boolean } = {}
): string {
  const value = Number(amount);
  const safeValue = Number.isFinite(value) ? value : 0;
  const override = plain ? currency.toUpperCase() : currencySignOverride(currency);
  // A multi-letter marker such as "AED" reads wrong glued to the digits; a
  // sign such as the dirham sits right against them.
  const separatorFor = (symbol: string) => (/[A-Za-z]$/.test(symbol) ? String.fromCharCode(0xa0) : "");

  // Stores priced in whole amounts (premium furniture, ₹1,48,000) can drop
  // ".00"; a price with paise or fils still shows both decimals.
  const trimWhole = process.env.NEXT_PUBLIC_PRICE_TRIM_ZERO_DECIMALS === "true" && Number.isInteger(safeValue);
  const digits = trimWhole ? 0 : 2;

  try {
    const parts = new Intl.NumberFormat(process.env.NEXT_PUBLIC_LOCALE || "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).formatToParts(safeValue);
    if (override === undefined) return parts.map((part) => part.value).join("");
    const currencyAt = parts.findIndex((part) => part.type === "currency");
    return parts
      .map((part, index) => {
        if (part.type === "currency") return override;
        // The locale's own spacing between code and number is replaced by
        // the separator chosen for this symbol.
        const adjacent = Math.abs(index - currencyAt) === 1;
        if (adjacent && part.type === "literal" && !part.value.trim()) return separatorFor(override);
        return part.value;
      })
      .join("");
  } catch {
    const symbol = override ?? getCurrencySymbol();
    return `${symbol}${separatorFor(symbol)}${safeValue.toFixed(digits)}`;
  }
}
