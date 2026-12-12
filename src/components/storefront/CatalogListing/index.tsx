import React from "react";
import { withPublicProduct } from "@/lib/catalog/public-product";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, ShoppingBag, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EmptyState } from "@/components/ui/empty-state";
import { RecommendationService } from "@/services/recommendation.service";
import { formatPrice } from "@/lib/config/store.config";
import {
  catalogQueryString,
  hasNarrowingFilters,
  parsePriceKey,
  priceCeiling,
  toggle,
  type CatalogQuery,
} from "@/lib/catalog/filters";
import { PriceSlider } from "./PriceSlider";
import { FilterPanel } from "./FilterPanel";
import type { PriceRange } from "@/types/commerce";
import type { Category, Product } from "@/types/database";
import { flattenCategoryTree } from "@/lib/catalog/categories";
import { toggleCategory, type CatalogFacets, type FacetOption } from "@/lib/catalog/facets";

export type { CatalogFacets } from "@/lib/catalog/facets";

export interface CatalogListingProps {
  products: Product[];
  total: number;
  totalPages: number;
  /** The category tree, as `CategoryService.getCategories` returns it. */
  categories: Category[];
  /** On a category page, `categories` holds just that page's slug. */
  filters: CatalogQuery;
  /** Base path filter links are built on — "/products" or "/categories/<slug>". */
  basePath: string;
  /** Facet options worked out from the products, see `catalogFacets` in lib/catalog/facets. */
  facets: CatalogFacets;
}

const SORT_OPTIONS = [
  { label: "Recommended", value: "featured" },
  { label: "Best selling", value: "bestselling" },
  { label: "What's new", value: "newest" },
  { label: "Price: low to high", value: "price_asc" },
  { label: "Price: high to low", value: "price_desc" },
  { label: "Name A–Z", value: "name_asc" },
  { label: "Name Z–A", value: "name_desc" },
];

/**
 * One filter row.
 *
 * Rendered with a visible box rather than as a bare text link, for two reasons.
 * The control communicates "this toggles" before the label is read — a column
 * of plain links reads as navigation, not as filters. And the previous active
 * state was `font-bold text-brand-primary`, which on a monochrome brand is the
 * same colour as the inactive text: weight was carrying the entire signal.
 * A filled box survives any palette.
 *
 * `aria-current` carries the state programmatically, which weight alone never
 * did for a screen reader.
 */
function FilterOption({
  href,
  active,
  label,
  count,
  indent = false,
}: {
  href: string;
  active: boolean;
  label: string;
  /** Products this option would show, given the other filters. */
  count?: number;
  /** Sets a category in under its department. */
  indent?: boolean;
}) {
  return (
    <li className={indent ? "pl-5" : undefined}>
      <Link
        href={href}
        aria-current={active ? "true" : undefined}
        className={`group flex items-center gap-2.5 py-1.5 text-sm transition-colors ${
          active ? "font-semibold text-brand-ink" : "text-brand-muted-ink hover:text-brand-ink"
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-brand-sm border transition-colors ${
            active
              ? "border-brand-ink bg-brand-ink"
              : "border-brand-border-strong group-hover:border-brand-ink"
          }`}
        >
          {active && <Check className="h-3 w-3 text-white" strokeWidth={3} />}
        </span>
        <span className="flex-1">{label}</span>
        {count !== undefined && <span className="text-xs font-normal text-brand-faint-ink">{count}</span>}
      </Link>
    </li>
  );
}

/** A titled block in the filter rail. Hairline separated, not boxed. */
function FilterGroup({
  title,
  children,
  first = false,
}: {
  title: string;
  children: React.ReactNode;
  first?: boolean;
}) {
  return (
    <div className={first ? "" : "border-t border-brand-border pt-4"}>
      <h2 className="mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-ink">
        {title}
      </h2>
      <ul>{children}</ul>
    </div>
  );
}

/**
 * Shared catalog grid used by /products and every category page.
 *
 * Filter state lives entirely in the URL. That is deliberate: a filtered view
 * is then linkable, shareable, back-buttonable and — with the right canonical —
 * crawlable, none of which is true of filters held in React state.
 */
export async function CatalogListing({
  products,
  total,
  totalPages,
  categories,
  filters,
  basePath,
  facets,
}: CatalogListingProps) {
  const { brands, families, concentrations, sizes, concerns, departments, singleDepartment } = facets;
  const withStats = withPublicProduct(await RecommendationService.withStats(products));

  /**
   * Build a URL that changes some filters and keeps the rest.
   *
   * Page defaults to 1: changing a filter must reset paging, or a shopper on
   * page 4 lands on an empty page 4 of a narrower result set.
   *
   * A category page keeps its own clean URL while its category is the only one
   * selected. Any other category choice moves to /products, which takes a list.
   */
  const buildHref = (changes: Partial<CatalogQuery>) => {
    const merged: CatalogQuery = { ...filters, page: 1, ...changes };
    const stay =
      basePath !== "/products" &&
      merged.categories.length === 1 &&
      merged.categories[0] === filters.categories[0];
    const query = catalogQueryString(merged, { includeCategories: !stay });
    const base = stay ? basePath : "/products";
    return query ? `${base}?${query}` : base;
  };

  const clearAllHref = buildHref({
    categories: [],
    prices: [],
    brands: [],
    families: [],
    types: [],
    sizes: [],
    concerns: [],
    inStock: false,
  });

  const hasActiveFilters = hasNarrowingFilters(filters);

  // Department-specific filters (fragrance family, concern, ...) wait until
  // the results sit in one department, unless one is already chosen.
  const shows = (options: FacetOption[]) =>
    options.some((option) => option.active) || (singleDepartment && options.length > 1);

  const bandLabel = (key: string) => priceRangeLabel(parsePriceKey(key) ?? {});
  // The slider shows one range; several legacy bands collapse to their span.
  const appliedRanges = filters.prices.map((key) => parsePriceKey(key)).filter(Boolean) as PriceRange[];
  const sliderMin = appliedRanges.length ? Math.min(...appliedRanges.map((r) => r.min ?? 0)) : undefined;
  const sliderMax = appliedRanges.length
    ? Math.max(...appliedRanges.map((r) => r.max ?? facets.priceCeiling))
    : undefined;

  /**
   * What is currently narrowing the results, and how to undo each one.
   *
   * Rendered as removable chips. Without this a shopper can see that fewer
   * products are showing but not what caused it, and can only reset everything
   * at once — the difference between "drop the price band" and "start over".
   */
  const allCategories = flattenCategoryTree(categories);
  const appliedFilters: { label: string; removeHref: string }[] = [
    ...filters.categories.map((slug) => ({
      label: allCategories.find((c) => c.slug === slug)?.name ?? slug,
      removeHref: buildHref({ categories: toggle(filters.categories, slug) }),
    })),
    ...filters.prices.map((key) => ({
      label: bandLabel(key),
      removeHref: buildHref({ prices: toggle(filters.prices, key) }),
    })),
    ...filters.brands.map((brand) => ({
      label: brand,
      removeHref: buildHref({ brands: toggle(filters.brands, brand) }),
    })),
    ...filters.families.map((family) => ({
      label: family,
      removeHref: buildHref({ families: toggle(filters.families, family) }),
    })),
    ...filters.types.map((type) => ({
      label: type,
      removeHref: buildHref({ types: toggle(filters.types, type) }),
    })),
    ...filters.sizes.map((size) => ({
      label: size,
      removeHref: buildHref({ sizes: toggle(filters.sizes, size) }),
    })),
    ...filters.concerns.map((concern) => ({
      label: concern,
      removeHref: buildHref({ concerns: toggle(filters.concerns, concern) }),
    })),
    ...(filters.inStock ? [{ label: "In stock only", removeHref: buildHref({ inStock: false }) }] : []),
  ];

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-4 lg:gap-10">
      {/* Filters. A <details> element gives a working accordion on phones with
          no JavaScript; collapsed there so products come first. */}
      <aside className="lg:col-span-1 lg:sticky lg:top-[calc(var(--header-h,6rem)+1.5rem)] lg:max-h-[calc(100vh-var(--header-h,6rem)-3rem)] lg:self-start lg:overflow-y-auto lg:overscroll-contain lg:pr-2">
        {/* Boxed on phones, where it is a collapsible panel that needs an edge.
            Borderless on desktop: a card around a permanently-open sidebar adds
            a frame the eye has to cross for no information, which is a large
            part of why the rail read as a generic widget. */}
        <FilterPanel className="group rounded-brand-xl border border-brand-border bg-white lg:rounded-none lg:border-0 lg:bg-transparent">
          <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-bold text-brand-ink lg:hidden">
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" /> Filters
              {hasActiveFilters && (
                <span className="rounded-full bg-brand-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                  on
                </span>
              )}
            </span>
            <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" />
          </summary>

          <div className="space-y-4 border-t border-brand-border p-4 lg:border-t-0 lg:p-0">
            {/* Applied filters, each individually removable.
                Previously the only affordance was a red "Clear all filters"
                link, which forced an all-or-nothing reset and gave no summary
                of what was actually applied. */}
            {appliedFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                {appliedFilters.map((applied) => (
                  <Link
                    key={applied.removeHref}
                    href={applied.removeHref}
                    className="inline-flex items-center gap-1.5 rounded-brand border border-brand-ink bg-brand-ink px-2.5 py-1 text-[11px] font-semibold text-white transition-opacity hover:opacity-80"
                  >
                    {applied.label}
                    <X className="h-3 w-3" aria-hidden="true" />
                    <span className="sr-only">Remove filter</span>
                  </Link>
                ))}
                {appliedFilters.length > 1 && (
                  <Link
                    href={clearAllHref}
                    className="px-1 text-[11px] font-semibold text-brand-muted-ink underline underline-offset-2 hover:text-brand-ink"
                  >
                    Clear all
                  </Link>
                )}
              </div>
            )}

            {departments.length > 0 && (
              <FilterGroup title="Category" first={appliedFilters.length === 0}>
                {/* Departments, and the categories inside the one in view.
                    "All products" is the absence of a choice. */}
                <FilterOption
                  href={buildHref({ categories: [] })}
                  active={filters.categories.length === 0}
                  label="All products"
                />
                {departments.map((department) => (
                  <React.Fragment key={department.value}>
                    <FilterOption
                      href={buildHref({ categories: toggleCategory(filters.categories, department.value, categories) })}
                      active={department.active}
                      label={department.label}
                      count={department.count}
                    />
                    {department.categories.map((category) => (
                      <FilterOption
                        key={category.value}
                        href={buildHref({ categories: toggleCategory(filters.categories, category.value, categories) })}
                        active={category.active}
                        label={category.label}
                        count={category.count}
                        indent
                      />
                    ))}
                  </React.Fragment>
                ))}
              </FilterGroup>
            )}

            {!singleDepartment && (
              <p className="text-xs text-brand-muted-ink">
                Choose {departments.map((d) => d.label).join(" or ")} to see more filters.
              </p>
            )}

            {facets.priceCeiling > 0 && (
              <FilterGroup title="Price">
                <li className="list-none">
                  <PriceSlider
                    ceiling={facets.priceCeiling}
                    min={sliderMin}
                    max={sliderMax}
                    baseHref={buildHref({ prices: [] })}
                  />
                </li>
              </FilterGroup>
            )}

            {shows(concerns) && (
              <FilterGroup title="Concern">
                {concerns.map((option) => (
                  <FilterOption
                    key={option.value}
                    href={buildHref({ concerns: toggle(filters.concerns, option.value) })}
                    active={option.active}
                    label={option.label}
                    count={option.count}
                  />
                ))}
              </FilterGroup>
            )}

            {shows(families) && (
              <FilterGroup title="Fragrance family">
                {families.map((option) => (
                  <FilterOption
                    key={option.value}
                    href={buildHref({ families: toggle(filters.families, option.value) })}
                    active={option.active}
                    label={option.label}
                    count={option.count}
                  />
                ))}
              </FilterGroup>
            )}

            {shows(concentrations) && (
              <FilterGroup title="Concentration">
                {concentrations.map((option) => (
                  <FilterOption
                    key={option.value}
                    href={buildHref({ types: toggle(filters.types, option.value) })}
                    active={option.active}
                    label={option.label}
                    count={option.count}
                  />
                ))}
              </FilterGroup>
            )}

            {shows(sizes) && (
              <FilterGroup title="Size">
                {sizes.map((option) => (
                  <FilterOption
                    key={option.value}
                    href={buildHref({ sizes: toggle(filters.sizes, option.value) })}
                    active={option.active}
                    label={option.label}
                    count={option.count}
                  />
                ))}
              </FilterGroup>
            )}

            {(brands.length > 1 || brands.some((b) => b.active)) && (
              <FilterGroup title="Brand">
                <div className="max-h-56 overflow-y-auto">
                  {brands.map((option) => (
                    <FilterOption
                      key={option.value}
                      href={buildHref({ brands: toggle(filters.brands, option.value) })}
                      active={option.active}
                      label={option.label}
                      count={option.count}
                    />
                  ))}
                </div>
              </FilterGroup>
            )}

            <FilterGroup title="Availability">
              <FilterOption
                href={buildHref({ inStock: !filters.inStock })}
                active={Boolean(filters.inStock)}
                label="In stock only"
              />
            </FilterGroup>
          </div>
        </FilterPanel>
      </aside>

      {/* Results */}
      <div className="lg:col-span-3">
        <div className="sticky top-[var(--header-h,0px)] z-30 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-brand-border bg-brand-surface/95 py-3 backdrop-blur">
          <p className="text-xs font-medium text-brand-muted-ink">
            <span className="font-bold text-brand-ink">{total}</span>{" "}
            {total === 1 ? "product" : "products"}
          </p>

          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="flex-shrink-0 text-[11px] font-bold uppercase tracking-wider text-brand-faint-ink">
              Sort
            </span>
            {SORT_OPTIONS.map((option) => (
              <Link
                key={option.value}
                href={buildHref({ sort: option.value })}
                className={`flex-shrink-0 whitespace-nowrap rounded-brand-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  (filters.sort || "featured") === option.value
                    ? "border-brand-ink bg-brand-ink text-white"
                    : "border-brand-border text-brand-muted-ink hover:border-brand-ink"
                }`}
              >
                {option.label}
              </Link>
            ))}
          </div>
        </div>

        {withStats.length === 0 ? (
          <div className="space-y-4">
            <EmptyState
              icon={ShoppingBag}
              title={filters.q ? `No results for “${filters.q}”` : "Nothing matches those filters"}
              description="Try widening the price range or clearing a filter to see more."
              actionText="Clear filters"
              actionHref={clearAllHref}
            />
            <p className="text-center text-sm text-brand-muted-ink">
              Can&apos;t find what you&apos;re looking for?{" "}
              <Link href="/contact" className="font-medium text-brand-primary underline underline-offset-2">
                Get in touch
              </Link>{" "}
              and we&apos;ll help.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
            {withStats.map(({ product, stats }, index) => (
              <ProductCard
                key={product.id}
                product={product}
                stats={stats}
                // The first row is above the fold; marking it priority is what
                // fixes the Largest Contentful Paint on a catalog page.
                priority={index < 3}
              />
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <Pagination
            page={filters.page}
            totalPages={totalPages}
            buildHref={(page) => buildHref({ page })}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Windowed pagination.
 *
 * Rendering one link per page breaks down at scale — a 400-product catalog
 * would emit 34 links, and a large one hundreds, which is both unusable and a
 * crawl-budget problem.
 */
function Pagination({
  page,
  totalPages,
  buildHref,
}: {
  page: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  const window = 2;
  const pages: (number | "gap")[] = [];

  for (let index = 1; index <= totalPages; index++) {
    const nearCurrent = Math.abs(index - page) <= window;
    const isEdge = index === 1 || index === totalPages;

    if (nearCurrent || isEdge) {
      pages.push(index);
    } else if (pages[pages.length - 1] !== "gap") {
      pages.push("gap");
    }
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-10 flex items-center justify-center gap-1.5 border-t border-brand-border pt-8"
    >
      {page > 1 && (
        <Link
          href={buildHref(page - 1)}
          rel="prev"
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-brand bg-brand-subtle text-brand-muted-ink transition-colors hover:bg-brand-border"
        >
          <ChevronLeft className="h-4 w-4" />
        </Link>
      )}

      {pages.map((entry, index) =>
        entry === "gap" ? (
          <span key={`gap-${index}`} className="px-1 text-brand-faint-ink">
            …
          </span>
        ) : (
          <Link
            key={entry}
            href={buildHref(entry)}
            aria-current={entry === page ? "page" : undefined}
            className={`flex h-9 min-w-[2.25rem] items-center justify-center rounded-brand px-2 text-sm font-semibold transition-colors ${
              entry === page
                ? "bg-brand-primary text-white"
                : "bg-brand-subtle text-brand-muted-ink hover:bg-brand-border"
            }`}
          >
            {entry}
          </Link>
        )
      )}

      {page < totalPages && (
        <Link
          href={buildHref(page + 1)}
          rel="next"
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-brand bg-brand-subtle text-brand-muted-ink transition-colors hover:bg-brand-border"
        >
          <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </nav>
  );
}

/** "Under X", "X – Y" or "X and above". */
export function priceRangeLabel({ min, max }: PriceRange): string {
  if (min === undefined && max === undefined) return "Any price";
  if (min === undefined) return `Under ${formatPrice(max!)}`;
  if (max === undefined) return `${formatPrice(min)} and above`;
  return `${formatPrice(min)} – ${formatPrice(max)}`;
}
