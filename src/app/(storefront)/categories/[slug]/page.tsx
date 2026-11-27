import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { CategoryService } from "@/services/category.service";
import { ProductService } from "@/services/product.service";
import { CatalogListing } from "@/components/storefront/CatalogListing";
import { CategoryIndex, catalogFacets } from "@/lib/catalog/facets";
import { defaultThemeConfig } from "@/theme/theme.config";
import { ListingBanner, filterLanding, pickListingBanner } from "@/components/storefront/ListingBanner";
import { flattenCategoryTree } from "@/lib/catalog/categories";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/seo/structured-data";
import { canonicalUrl } from "@/lib/seo/site";
import { getStoreDisplayName } from "@/lib/config/store.config";
import { hasNarrowingFilters, parseCatalogQuery, toProductFilters, type RawSearchParams } from "@/lib/catalog/filters";

/**
 * Category landing page.
 *
 * This route previously redirected to `/products?category=<slug>`, which threw
 * away the most valuable SEO asset a catalog has. Category pages are what rank
 * for the high-intent head terms ("men's perfume", "linen shirts"): they get a
 * stable, clean URL, their own title and description, their own breadcrumb
 * trail and their own ItemList markup. A query-string variant of a shared
 * listing page can have none of those.
 */


interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<RawSearchParams>;
}

// Rendered per request, like /products: the filters live in searchParams, and
// a statically generated page that reads them fails for any category added
// after the build.
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const query = parseCatalogQuery(await searchParams);
  const category = await CategoryService.getCategoryBySlug(slug);

  if (!category) {
    return { title: "Category not found", robots: { index: false, follow: false } };
  }

  const storeName = getStoreDisplayName();
  const filtered = hasNarrowingFilters(query);

  return {
    title: category.name,
    description:
      category.description?.slice(0, 160) ||
      `Shop ${category.name.toLowerCase()} at ${storeName}. Free delivery on qualifying orders.`,
    alternates: { canonical: canonicalUrl(`/categories/${category.slug}`) },
    openGraph: {
      title: `${category.name} | ${storeName}`,
      description: category.description || undefined,
      url: canonicalUrl(`/categories/${category.slug}`),
      images: category.image_url ? [{ url: category.image_url }] : undefined,
    },
    // Filtered and paged variants stay crawlable but unindexed, so the clean
    // category URL is the only one competing for the term.
    // Omitted rather than undefined, so a demo deployment keeps its site-wide noindex.
    ...(filtered || query.page > 1 ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
  const { slug } = await params;
  // The category is the path; a `category` parameter here would be ignored.
  const query = { ...parseCatalogQuery(await searchParams), categories: [slug] };

  const category = await CategoryService.getCategoryBySlug(slug);
  if (!category || !category.is_active) notFound();

  // Filters are worked out over the whole department, so the categories
  // beside this one stay one click away.
  const categories = await CategoryService.getCategories(true);
  const department = new CategoryIndex(categories).root(category.id)?.slug ?? slug;
  const [result, facetSource] = await Promise.all([
    ProductService.getProducts({
      ...toProductFilters(query),
      categorySlugs: undefined,
      categorySlug: slug,
      limit: 12,
    }),
    ProductService.getProducts({ categorySlug: department, limit: 2000 }),
  ]);

  // This category, then its parents, for the banner lookup.
  const flat = flattenCategoryTree(categories);
  const trail: string[] = [];
  for (let node: (typeof flat)[number] | undefined = flat.find((c) => c.id === category.id); node; ) {
    trail.push(node.slug);
    node = node.parent_id ? flat.find((c) => c.id === node!.parent_id) : undefined;
  }
  // A brand or family picked inside the category gets that brand's or family's own header.
  const landing = filterLanding(query, defaultThemeConfig.brandLogos);
  const banner = landing?.banner ?? pickListingBanner(defaultThemeConfig.catalog?.banners, { categoryTrail: trail, query });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Products", path: "/products" },
            { name: category.name, path: `/categories/${category.slug}` },
          ]),
          itemListJsonLd(result.items, category.name),
        ]}
      />

      <nav aria-label="Breadcrumb" className="mb-5">
        <ol className="flex flex-wrap items-center gap-1 text-xs text-brand-muted-ink">
          <li>
            <Link href="/" className="transition-colors hover:text-brand-ink">
              Home
            </Link>
          </li>
          <ChevronRight className="h-3 w-3 text-brand-faint-ink" aria-hidden="true" />
          <li>
            <Link href="/products" className="transition-colors hover:text-brand-ink">
              Products
            </Link>
          </li>
          <ChevronRight className="h-3 w-3 text-brand-faint-ink" aria-hidden="true" />
          <li className="font-semibold text-brand-ink">{category.name}</li>
        </ol>
      </nav>

      {banner && (
        <ListingBanner
          banner={banner}
          count={result.total}
          logo={landing?.logo}
          basePath={`/categories/${category.slug}`}
          query={query}
          scope={landing?.scope ?? category.name}
        />
      )}

      {/* The banner titles the page; the heading stays for screen readers and
          search engines, and the description for crawlers. */}
      <header className={banner ? "sr-only" : "mb-6 border-b border-brand-border pb-5"}>
        <h1 className="font-heading text-2xl font-bold text-brand-ink sm:text-4xl">{category.name}</h1>
        {category.description && <p className="mt-2 max-w-2xl text-sm leading-relaxed text-brand-muted-ink">{category.description}</p>}
      </header>

      {/* Where the banner's re-sort cards land. */}
      <div id="products" className="scroll-mt-28" />

      <CatalogListing
        products={result.items}
        total={result.total}
        totalPages={result.totalPages}
        categories={categories}
        basePath={`/categories/${category.slug}`}
        facets={catalogFacets(facetSource.items, query, categories, defaultThemeConfig.catalog?.concerns)}
        filters={query}
      />
    </div>
  );
}
