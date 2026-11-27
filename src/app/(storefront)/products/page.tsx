import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight } from "lucide-react";
import { CategoryService } from "@/services/category.service";
import { ProductService } from "@/services/product.service";
import { CatalogListing } from "@/components/storefront/CatalogListing";
import { catalogFacets } from "@/lib/catalog/facets";
import { defaultThemeConfig } from "@/theme/theme.config";
import { ListingBanner, filterLanding, pickListingBanner } from "@/components/storefront/ListingBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo/structured-data";
import { absoluteUrl, canonicalUrl, getStoreDescription } from "@/lib/seo/site";
import { getStoreDisplayName } from "@/lib/config/store.config";
import {
  hasNarrowingFilters,
  parseCatalogQuery,
  toProductFilters,
  type CatalogQuery,
  type RawSearchParams,
} from "@/lib/catalog/filters";

export interface ProductsPageProps {
  searchParams: Promise<RawSearchParams>;
}

/** The family, when a single fragrance family is the only filter applied. */
function familyLanding(params: CatalogQuery): string | undefined {
  const onlyFamily =
    params.families.length === 1 &&
    !params.q &&
    !params.categories.length &&
    !params.brands.length &&
    !params.prices.length &&
    !params.types.length &&
    !params.sizes.length &&
    !params.inStock &&
    params.page === 1 &&
    (!params.sort || params.sort === "featured");
  return onlyFamily ? params.families[0] : undefined;
}

export async function generateMetadata({ searchParams }: ProductsPageProps): Promise<Metadata> {
  const params = parseCatalogQuery(await searchParams);
  const storeName = getStoreDisplayName();

  if (params.q) {
    return {
      title: `Search: ${params.q}`,
      // Search-result pages are near-infinite and thin; indexing them wastes
      // crawl budget and risks a "thin content" penalty.
      robots: { index: false, follow: true },
    };
  }

  const filtered = Boolean(params.categories.length || hasNarrowingFilters(params));

  // One fragrance family and nothing else is a landing page in its own right
  // ("woody perfumes"), so it is indexable with its own canonical.
  const family = familyLanding(params);
  if (family) {
    const path = `/products?family=${encodeURIComponent(family)}`;
    return {
      title: `${family} perfumes`,
      description: `Shop ${family.toLowerCase()} perfumes at ${storeName}. ${getStoreDescription()}`.slice(0, 160),
      // The query is the page here, so it stays in the canonical.
      alternates: { canonical: absoluteUrl(path) },
    };
  }

  return {
    title: "Shop all products",
    description: `Browse the full ${storeName} collection — new arrivals, best sellers and current offers.`,
    // Every faceted variant points back at the clean listing, so ranking
    // signals consolidate on one URL instead of splitting across thousands.
    alternates: { canonical: canonicalUrl("/products") },
    // Omitted rather than undefined, so a demo deployment keeps its site-wide noindex.
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = parseCatalogQuery(await searchParams);
  const [categories, result, facetSource] = await Promise.all([
    CategoryService.getCategories(true),
    ProductService.getProducts({ ...toProductFilters(params), limit: 12 }),
    // Facet options come from the products themselves (within any search),
    // so a store selling anything gets sensible filters without configuration.
    ProductService.getProducts({ searchQuery: params.q, limit: 2000 }),
  ]);

  const family = familyLanding(params);
  // Search results stay plain; browsing gets the campaign banner for its filters.
  const landing = params.q ? undefined : filterLanding(params, defaultThemeConfig.brandLogos);
  const banner = params.q ? undefined : landing?.banner ?? pickListingBanner(defaultThemeConfig.catalog?.banners, { query: params });
  const heading = params.q ? `Results for “${params.q}”` : family ? `${family} perfumes` : "All products";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Products", path: "/products" },
          ]),
          itemListJsonLd(result.items, heading),
        ]}
      />

      <nav aria-label="Breadcrumb" className="mb-5">
        <ol className="flex items-center gap-1 text-xs text-brand-muted-ink">
          <li>
            <Link href="/" className="transition-colors hover:text-brand-ink">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3 w-3 text-brand-faint-ink" aria-hidden="true" />
          <li className="font-semibold text-brand-ink">Products</li>
        </ol>
      </nav>

      {banner && (
        <ListingBanner
          banner={banner}
          count={result.total}
          logo={landing?.logo}
          basePath="/products"
          query={params}
          scope={landing?.scope}
        />
      )}

      {/* The banner already titles a browsed listing, so the heading stays for
          screen readers and search engines only; search results show it. */}
      {params.q ? (
        <header className="mb-6 border-b border-brand-border pb-5">
          <h1 className="font-heading text-2xl font-bold text-brand-ink sm:text-4xl">{heading}</h1>
          <p className="mt-1.5 text-sm text-brand-muted-ink">
            {result.total} {result.total === 1 ? "match" : "matches"} found.
          </p>
        </header>
      ) : (
        <h1 className="sr-only">{heading}</h1>
      )}

      {/* Where the banner's re-sort cards land. */}
      <div id="products" className="scroll-mt-28" />

      <CatalogListing
        products={result.items}
        total={result.total}
        totalPages={result.totalPages}
        categories={categories}
        basePath="/products"
        facets={catalogFacets(facetSource.items, params, categories, defaultThemeConfig.catalog?.concerns)}
        filters={params}
      />
    </div>
  );
}
