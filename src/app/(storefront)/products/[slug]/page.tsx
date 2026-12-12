import React from "react";
import { toPublicProduct, toPublicProducts } from "@/lib/catalog/public-product";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductService } from "@/services/product.service";
import { RecommendationService } from "@/services/recommendation.service";
import { ReviewService } from "@/services/review.service";
import { StorefrontService } from "@/services/storefront.service";
import { canonicalUrl } from "@/lib/seo/site";
import { breadcrumbJsonLd, faqJsonLd, productFaq, productJsonLd } from "@/lib/seo/structured-data";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductRail } from "@/components/storefront/ProductRail";
import { fragranceOf } from "@/lib/catalog/fragrance";
import { FrequentlyBoughtTogether } from "@/components/storefront/FrequentlyBoughtTogether";
import { RecentlyViewed } from "@/components/storefront/RecentlyViewed";
import { ProductReviews } from "@/components/storefront/ProductReviews";
import { ProductDetailClient } from "./ProductDetailClient";
import { scheduledPublishAt } from "@/lib/commerce/selling-rules";

export interface ProductPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product =
    (await ProductService.getProductBySlug(slug)) || (await ProductService.getProductById(slug));

  if (!product || scheduledPublishAt(product)) {
    return { title: "Product not found", robots: { index: false, follow: false } };
  }

  const title = product.seo_title || product.name;
  const description =
    product.seo_description || product.short_description || product.description?.slice(0, 160);
  const primaryImage = product.images?.[0]?.url;
  const url = canonicalUrl(`/products/${product.slug}`);

  return {
    title,
    description,
    // Without a canonical, the same product reachable via a query string or a
    // trailing slash competes with itself in the index.
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: primaryImage
        ? [{ url: primaryImage, width: 1200, height: 1200, alt: product.name }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: primaryImage ? [primaryImage] : undefined,
    },
    // A draft or archived product still renders for a direct link but must not
    // be indexed as a live listing.
    robots:
      product.status === "active"
        ? undefined
        : { index: false, follow: false },
  };
}

export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product =
    (await ProductService.getProductBySlug(slug)) || (await ProductService.getProductById(slug));

  if (!product) notFound();

  // A product with a future launch time is active, saved and approved — and
  // must not be reachable by anyone who guesses the URL, or the schedule is
  // decorative and the drop leaks. Drafts keep their existing preview
  // behaviour (rendered, but noindex).
  if (scheduledPublishAt(product)) notFound();

  // Fetched in parallel: each is independent, and the page should not pay for
  // four sequential round trips before its first byte.
  const [stats, commerce, similar, reviews] = await Promise.all([
    RecommendationService.getStats(product.id),
    StorefrontService.getCommerceInfo(),
    RecommendationService.getSimilarProducts(product.id, { limit: 12 }),
    ReviewService.getPublicReviews(product.id),
  ]);
  // The bundle never repeats a product already in the similar row.
  const bundle = await RecommendationService.getFrequentlyBoughtTogether(product.id, {
    limit: 3,
    excludeProductIds: similar.map((p) => p.id),
  });

  const faq = productFaq(product);

  const breadcrumbs = [
    { name: "Home", path: "/" },
    { name: "Products", path: "/products" },
    ...(product.category
      ? [{ name: product.category.name, path: `/categories/${product.category.slug}` }]
      : []),
    { name: product.name, path: `/products/${product.slug}` },
  ];

  return (
    <>
      <JsonLd
        data={[
          productJsonLd({
            product,
            reviews,
            averageRating: stats?.average_rating ?? null,
            reviewCount: stats?.review_count ?? 0,
          }),
          breadcrumbJsonLd(breadcrumbs),
          ...(faq.length ? [faqJsonLd(faq)] : []),
        ]}
      />

      <ProductDetailClient product={toPublicProduct(product)} stats={stats} commerce={commerce} />

      {/*
        Section order is load-bearing, not cosmetic.

        Scroll-depth data on product pages is consistent across every large
        retailer: attention falls off sharply below the fold, and reviews are
        sought deliberately by a minority who scroll for them. Putting
        recommendations after a long review list therefore buries the highest
        commercial-intent modules on the page — which is exactly what was
        happening here, and why they read as missing.

        Recommendations first, reviews second, recently viewed last.
      */}
      <div className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        {bundle.length > 0 && (
          <div className="border-t border-brand-border pt-10">
            <FrequentlyBoughtTogether anchor={toPublicProduct(product)} companions={toPublicProducts(bundle)} />
          </div>
        )}

        {similar.length > 0 && (
          <div className="border-t border-brand-border">
            <ProductRail
              title="Similar products"
              subtitle={
                fragranceOf(product).families?.length
                  ? "Close in scent, for the same wearer and budget"
                  : "More styles they'll love, at a similar price"
              }
              products={similar}
              href={
                fragranceOf(product).families?.length
                  ? `/products?${fragranceOf(product)
                      .families!.map((f) => `family=${encodeURIComponent(f)}`)
                      .join("&")}`
                  : "/products"
              }
              hrefLabel="Browse all"
            />
          </div>
        )}

        {faq.length > 0 && (
          <section aria-labelledby="product-faq" className="border-t border-brand-border py-10">
            <h2 id="product-faq" className="section-title mb-4">
              Questions about {product.name}
            </h2>
            <div className="divide-y divide-brand-border rounded-brand-xl border border-brand-border bg-brand-surface">
              {faq.map((entry) => (
                <details key={entry.question} className="p-5">
                  <summary className="cursor-pointer font-medium text-brand-ink">{entry.question}</summary>
                  <p className="mt-2 text-sm text-brand-muted-ink">{entry.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        <div id="reviews" className="scroll-mt-24 border-t border-brand-border pt-10">
          <ProductReviews productId={product.id} productName={product.name} />
        </div>

        <div className="border-t border-brand-border">
          <RecentlyViewed excludeIds={[product.id]} />
        </div>
      </div>
    </>
  );
}
