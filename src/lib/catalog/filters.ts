import type { PriceRange, ProductFilterParams } from "@/types/commerce";

/**
 * Catalog filter state as it lives in the URL.
 *
 * Each facet is a list: several brands, price bands or categories can be on at
 * once. Within a facet the choices widen the results (Lattafa OR Armaf);
 * across facets they narrow them (Lattafa OR Armaf, AND under 100). A list is
 * written as a repeated parameter, `?brand=Lattafa&brand=Armaf`, so the
 * single-value links already in circulation (`?brand=Lattafa`) keep working.
 */
export interface CatalogQuery {
  categories: string[];
  brands: string[];
  /** Price band keys, see `priceKey`. */
  prices: string[];
  /** Fragrance families, `?family=Woody`. */
  families: string[];
  /** Concentrations, `?type=Eau de Parfum`. */
  types: string[];
  /** Bottle sizes, `?size=100ml`. */
  sizes: string[];
  /** Concern tags, `?concern=Acne %26 Blemishes`. */
  concerns: string[];
  q?: string;
  inStock: boolean;
  sort?: string;
  page: number;
}

export type RawSearchParams = Record<string, string | string[] | undefined>;

/** Every non-empty value of a parameter, de-duplicated, in URL order. */
function all(params: RawSearchParams, key: string): string[] {
  const raw = params[key];
  const values = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}

function first(params: RawSearchParams, key: string): string | undefined {
  return all(params, key)[0];
}

export function parseCatalogQuery(params: RawSearchParams): CatalogQuery {
  const prices = all(params, "price");
  // Links from before multi-select carried one range as minPrice/maxPrice.
  const legacy = `${first(params, "minPrice") ?? ""}-${first(params, "maxPrice") ?? ""}`;
  if (legacy !== "-") prices.push(legacy);
  return {
    categories: all(params, "category"),
    brands: all(params, "brand"),
    families: all(params, "family"),
    types: all(params, "type"),
    sizes: all(params, "size"),
    concerns: all(params, "concern"),
    prices: [...new Set(prices)].filter((key) => parsePriceKey(key) !== null),
    q: first(params, "q"),
    inStock: first(params, "inStock") === "true",
    sort: first(params, "sort"),
    page: Math.max(1, Number(first(params, "page")) || 1),
  };
}

/** Writes filter state back as a query string, omitting defaults. */
export function catalogQueryString(query: CatalogQuery, { includeCategories = true } = {}): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (includeCategories) for (const slug of query.categories) params.append("category", slug);
  for (const key of query.prices) params.append("price", key);
  for (const brand of query.brands) params.append("brand", brand);
  for (const family of query.families) params.append("family", family);
  for (const type of query.types) params.append("type", type);
  for (const size of query.sizes) params.append("size", size);
  for (const concern of query.concerns) params.append("concern", concern);
  if (query.inStock) params.set("inStock", "true");
  if (query.sort && query.sort !== "featured") params.set("sort", query.sort);
  if (query.page > 1) params.set("page", String(query.page));
  return params.toString();
}

/** URL key for a price band: "-100", "100-180" or "180-". */
export function priceKey(range: PriceRange): string {
  return `${range.min ?? ""}-${range.max ?? ""}`;
}

/** The band a key names, or null for anything malformed. */
export function parsePriceKey(key: string): PriceRange | null {
  const match = /^(\d+(?:\.\d+)?)?-(\d+(?:\.\d+)?)?$/.exec(key);
  if (!match || (match[1] === undefined && match[2] === undefined)) return null;
  const range = finiteRange({
    min: match[1] === undefined ? undefined : Number(match[1]),
    max: match[2] === undefined ? undefined : Number(match[2]),
  });
  if (range.min !== undefined && range.max !== undefined && range.min > range.max) return null;
  return range;
}

/** Drops bounds that are not finite numbers; they arrive from the query string. */
export function finiteRange(range: PriceRange): PriceRange {
  const bound = (value: unknown) => (value != null && Number.isFinite(Number(value)) ? Number(value) : undefined);
  return { min: bound(range.min), max: bound(range.max) };
}

/** Adds the value if absent, removes it if present. */
export function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

/** True when anything beyond category and sort narrows the listing. */
export function hasNarrowingFilters(query: CatalogQuery): boolean {
  return Boolean(
    query.brands.length ||
      query.prices.length ||
      query.families.length ||
      query.types.length ||
      query.sizes.length ||
      query.concerns.length ||
      query.inStock
  );
}

/** Repository filter parameters for a catalog query. */
export function toProductFilters(query: CatalogQuery): ProductFilterParams {
  return {
    categorySlugs: query.categories,
    searchQuery: query.q,
    priceRanges: query.prices.map((key) => parsePriceKey(key)!).filter(Boolean),
    brands: query.brands,
    families: query.families,
    concentrations: query.types,
    sizes: query.sizes,
    concerns: query.concerns,
    inStockOnly: query.inStock,
    sortBy: (query.sort as ProductFilterParams["sortBy"]) || "featured",
    page: query.page,
  };
}

/**
 * Top of the price slider: the highest price rounded up to a round number,
 * so 389 reads 400 and 1,240 reads 1,300.
 */
export function priceCeiling(prices: number[]): number {
  const highest = Math.max(0, ...prices.filter((price) => Number.isFinite(price)));
  if (highest <= 0) return 0;
  const step = highest <= 100 ? 10 : highest <= 1000 ? 50 : highest <= 5000 ? 100 : 500;
  return Math.ceil((highest + 0.01) / step) * step;
}
