import type { Category, Product } from "@/types/database";
import { flattenCategoryTree, withDescendantIds, type FlatCategory } from "./categories";
import { parsePriceKey, priceCeiling, type CatalogQuery } from "./filters";

/*
 * Catalog facets worked out from the products themselves, the way the large
 * marketplaces do it:
 *
 * - every option is computed against the other active filters, so it is only
 *   offered while it still finds something, and carries that count;
 * - within one filter the options combine with OR, so an option's count
 *   ignores that filter's own choices (picking Lattafa never hides Armaf);
 * - categories narrow step by step: departments first, then the categories
 *   inside the chosen one;
 * - filters that only describe one department's products (fragrance family,
 *   skin concern) appear once the results sit inside a single department.
 */

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  active: boolean;
}

export interface DepartmentFacet extends FacetOption {
  /** The categories products are filed in under this department. Empty while it is collapsed. */
  categories: FacetOption[];
}

export interface CatalogFacets {
  /** Top of the price slider. */
  priceCeiling: number;
  departments: DepartmentFacet[];
  brands: FacetOption[];
  families: FacetOption[];
  concentrations: FacetOption[];
  sizes: FacetOption[];
  concerns: FacetOption[];
  /** False while the results span several departments; department-specific filters wait until one is chosen. */
  singleDepartment: boolean;
}

type Dimension = "categories" | "brands" | "families" | "types" | "sizes" | "concerns" | "prices" | "inStock";

/** Lookups over the category tree: each category's department and the ids beneath it. */
export class CategoryIndex {
  readonly flat: FlatCategory[];
  private readonly byId: Map<string, FlatCategory>;
  private readonly bySlug: Map<string, FlatCategory>;

  constructor(tree: Category[]) {
    this.flat = flattenCategoryTree(tree);
    this.byId = new Map(this.flat.map((c) => [c.id, c]));
    this.bySlug = new Map(this.flat.map((c) => [c.slug, c]));
  }

  get(slug: string): FlatCategory | undefined {
    return this.bySlug.get(slug);
  }

  /** The top-level category above (or equal to) a category id. */
  root(id: string | null | undefined): FlatCategory | undefined {
    let category = id ? this.byId.get(id) : undefined;
    while (category?.parent_id && this.byId.has(category.parent_id)) category = this.byId.get(category.parent_id);
    return category;
  }

  /** Ids of the category with this slug and everything beneath it. */
  ids(slug: string): string[] {
    const category = this.bySlug.get(slug);
    return category ? withDescendantIds([category.id], this.flat) : [];
  }

  /** True when `ancestor` is `slug` or sits above it. */
  contains(ancestor: string, slug: string): boolean {
    const target = this.bySlug.get(slug);
    return Boolean(target && this.ids(ancestor).includes(target.id));
  }

  /** Categories products are filed in under a department: the leaves of its branch. */
  leaves(department: FlatCategory): FlatCategory[] {
    const ids = new Set(this.ids(department.slug));
    return this.flat.filter(
      (c) => ids.has(c.id) && c.id !== department.id && !this.flat.some((child) => child.parent_id === c.id)
    );
  }
}

const spec = (product: Product, key: string) => {
  const value = product.metadata?.specifications?.[key];
  return typeof value === "string" ? value : null;
};
const familiesOf = (product: Product): string[] => product.metadata?.fragrance?.families ?? [];
/**
 * Sizes a product can be bought in: a bottle size from its specifications, or
 * the Size option of each active variant that is in stock (apparel). Mirrors
 * the repository's size filter.
 */
const sizesOf = (product: Product): string[] => {
  const variantSizes = (product.variants ?? [])
    .filter((v) => v.is_active && (v.stock > 0 || product.track_inventory === false))
    .map((v) => (v.attributes as Record<string, string> | undefined)?.Size)
    .filter((size): size is string => Boolean(size));
  const specSize = spec(product, "Size");
  return specSize ? [specSize, ...variantSizes] : variantSizes;
};

/** Whether a product passes the query, ignoring one filter. Mirrors the repository filters. */
export function productMatches(product: Product, query: CatalogQuery, index: CategoryIndex, except?: Dimension) {
  const on = (dimension: Dimension, list: unknown[]) => dimension !== except && list.length > 0;
  if (on("categories", query.categories)) {
    const ids = new Set(query.categories.flatMap((slug) => index.ids(slug)));
    if (!product.category_id || !ids.has(product.category_id)) return false;
  }
  if (on("brands", query.brands) && !query.brands.includes(product.brand?.trim() ?? "")) return false;
  if (on("families", query.families) && !familiesOf(product).some((f) => query.families.includes(f))) return false;
  if (on("types", query.types) && !query.types.includes(spec(product, "Concentration") ?? "")) return false;
  if (on("sizes", query.sizes) && !sizesOf(product).some((size) => query.sizes.includes(size))) return false;
  if (on("concerns", query.concerns) && !(product.tags ?? []).some((t) => query.concerns.includes(t))) return false;
  if (on("prices", query.prices)) {
    const price = Number(product.price);
    const inside = query.prices.some((key) => {
      const range = parsePriceKey(key);
      return range && (range.min === undefined || price >= range.min) && (range.max === undefined || price <= range.max);
    });
    if (!inside) return false;
  }
  if (except !== "inStock" && query.inStock && !(product.stock_quantity > 0)) return false;
  return true;
}

/** Options for one filter: each value's count among products passing every other filter. */
function options(
  pool: Product[],
  values: (product: Product) => (string | null | undefined)[],
  selected: string[],
  order?: (a: string, b: string) => number
): FacetOption[] {
  const counts = new Map<string, number>();
  for (const product of pool) {
    for (const value of new Set(values(product).map((v) => v?.trim()).filter(Boolean) as string[])) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  // A chosen value stays listed even when nothing else matches, so it can be undone.
  for (const value of selected) if (!counts.has(value)) counts.set(value, 0);
  return [...counts]
    .sort(([a], [b]) => (order ? order(a, b) : a.localeCompare(b)))
    .map(([value, count]) => ({ value, label: value, count, active: selected.includes(value) }));
}

/**
 * Facets for a pool of products (the whole catalog, or a department) under a
 * query. `concernOrder` is the theme's list: only those tags are offered, in
 * that order.
 */
export function catalogFacets(
  pool: Product[],
  query: CatalogQuery,
  tree: Category[],
  concernOrder: string[] = []
): CatalogFacets {
  const index = new CategoryIndex(tree);
  const without = (dimension: Dimension) => pool.filter((p) => productMatches(p, query, index, dimension));

  // Departments and their categories, counted without the category filter.
  const forCategories = without("categories");
  const departments = index.flat
    .filter((c) => c.depth === 0)
    .map((department) => {
      const ids = new Set(index.ids(department.slug));
      const count = forCategories.filter((p) => p.category_id && ids.has(p.category_id)).length;
      const active = query.categories.includes(department.slug);
      const categories = index.leaves(department).map((leaf) => ({
        value: leaf.slug,
        label: leaf.name,
        count: forCategories.filter((p) => p.category_id === leaf.id).length,
        active: query.categories.includes(leaf.slug),
      }));
      return { value: department.slug, label: department.name, count, active, categories };
    })
    .filter((d) => d.count > 0 || d.active || d.categories.some((c) => c.active))
    .map((d) => ({ ...d, categories: d.categories.filter((c) => c.count > 0 || c.active) }));
  // A department opens to its categories once it, or one of them, is chosen,
  // or when it is the only department in view.
  const opened = departments.map((d) => ({
    ...d,
    categories:
      d.active || d.categories.some((c) => c.active) || departments.length === 1 ? d.categories : [],
  }));

  // Do the results sit inside one department?
  const results = pool.filter((p) => productMatches(p, query, index));
  const roots = new Set(results.map((p) => index.root(p.category_id)?.slug).filter(Boolean));
  const singleDepartment = roots.size <= 1;

  const numeric = (a: string, b: string) => parseFloat(a) - parseFloat(b) || a.localeCompare(b);
  const rank = (a: string, b: string) => concernOrder.indexOf(a) - concernOrder.indexOf(b);

  return {
    priceCeiling: priceCeiling(without("prices").map((p) => Number(p.price))),
    departments: opened,
    brands: options(without("brands"), (p) => [p.brand], query.brands),
    families: options(without("families"), familiesOf, query.families),
    concentrations: options(without("types"), (p) => [spec(p, "Concentration")], query.types),
    sizes: options(without("sizes"), sizesOf, query.sizes, numeric),
    concerns: options(
      without("concerns"),
      (p) => (p.tags ?? []).filter((tag) => concernOrder.includes(tag)),
      query.concerns,
      rank
    ),
    singleDepartment,
  };
}

/**
 * The category list after clicking a category option.
 *
 * Choosing a category replaces whatever above or below it was chosen, so
 * picking Serums inside Cosmetics narrows to Serums instead of adding it to
 * a list that already holds all of Cosmetics. Unticking a department's last
 * chosen category falls back to the department.
 */
export function toggleCategory(selected: string[], slug: string, tree: Category[]): string[] {
  const index = new CategoryIndex(tree);
  if (selected.includes(slug)) {
    const rest = selected.filter((s) => s !== slug);
    const category = index.get(slug);
    const department = category ? index.root(category.id) : undefined;
    const keepsDepartment = rest.some((s) => department && index.contains(department.slug, s));
    return department && department.slug !== slug && !keepsDepartment ? [...rest, department.slug] : rest;
  }
  return [...selected.filter((s) => !index.contains(s, slug) && !index.contains(slug, s)), slug];
}
