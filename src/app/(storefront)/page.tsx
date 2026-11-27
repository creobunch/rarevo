import React from "react";
import type { Metadata } from "next";
import { CategoryService } from "@/services/category.service";
import { ProductService } from "@/services/product.service";
import { SettingsService } from "@/services/settings.service";
import { RecommendationService } from "@/services/recommendation.service";
import { DynamicSectionRenderer } from "@/components/storefront/sections/DynamicSectionRenderer";
import { HeroCarousel } from "@/components/storefront/sections/HeroCarousel";
import { HomeDesignService } from "@/services/home-design.service";
import { ProductRail } from "@/components/storefront/ProductRail";
import { RecentlyViewed } from "@/components/storefront/RecentlyViewed";
import {
  AgePicker,
  AudienceSplit,
  EditorialBanner,
  FabricStory,
  KidsFaq,
  PromiseTicker,
  SizingHelp,
  StoryBand,
  StyleTiles,
} from "@/components/storefront/kids/KidsSections";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { flattenCategoryTree, withDescendantIds } from "@/lib/catalog/categories";

export const revalidate = 60; // ISR revalidation

export const metadata: Metadata = {
  title: { absolute: "Little Cherries | Premium 100% Cotton Kids Wear in the UAE, Ages 2–8" },
  description:
    "Shop premium 100% cotton kids wear for ages 2 to 8: girls' dresses, boys' T-shirts, polo sets, cargo sets and unisex co-ord sets. Delivery across the UAE from Little Cherries, Abu Dhabi.",
  alternates: { canonical: canonicalUrl("/") },
};

/**
 * Homepage, ordered the way a parent shops: the brand promise and a route to
 * "my child" (girls, boys, style, age) first; then what others buy and what is
 * new; then the reasons to trust the fabric and the brand; finally answers and
 * a person to ask. Sections with nothing true to show render nothing.
 */
export default async function HomePage() {
  const [design, sections, categories, featured, bestSellers, newest, catalog] = await Promise.all([
    HomeDesignService.get(),
    SettingsService.getHomepageSections(true),
    CategoryService.getCategories(true),
    ProductService.getProducts({ featuredOnly: true, limit: 10 }),
    RecommendationService.getBestSellers({ limit: 10 }),
    ProductService.getProducts({ sortBy: "newest", inStockOnly: true, limit: 10 }),
    ProductService.getProducts({ limit: 1000 }),
  ]);

  // Live product counts per category, each including its subcategories.
  const all = flattenCategoryTree(categories);
  const counts: Record<string, number> = {};
  for (const category of all) {
    const ids = new Set(withDescendantIds([category.id], all));
    counts[category.slug] = catalog.items.filter((p) => p.category_id && ids.has(p.category_id)).length;
  }
  const inCategory = (slug: string) => {
    const root = all.find((c) => c.slug === slug);
    const ids = new Set(root ? withDescendantIds([root.id], all) : []);
    return catalog.items.filter((p) => p.category_id && ids.has(p.category_id)).slice(0, 10);
  };

  const { whatsapp } = getStoreContact();
  const enabled = sections.filter((section) => section.is_enabled && section.section_type !== "hero");

  return (
    <div className="w-full pb-8 pt-4 sm:pt-6">
      <div className="store-container">
        <section className="overflow-hidden rounded-brand-xl bg-brand-ivory" aria-label="Featured">
          <h1 className="sr-only">Little Cherries: premium 100% cotton kids wear for ages 2 to 8</h1>
          <HeroCarousel slides={design.slides} />
        </section>
        <PromiseTicker lines={design.ticker} />

        <StyleTiles counts={counts} tiles={design.categories} />
        <AgePicker counts={{}} />

        <RecentlyViewed />

        <div className="pt-10 sm:pt-14">
          <ProductRail
            title="Loved by little ones"
            subtitle="Our most-picked styles right now"
            products={bestSellers.length ? bestSellers : featured.items.length ? featured.items : catalog.items.slice(0, 10)}
            href="/products?sort=bestselling"
            hrefLabel="Shop all"
          />
        </div>

        <AudienceSplit cards={design.split} />

        <ProductRail
          title="Twirl-ready dresses"
          subtitle="Soft cotton frocks for girls aged 2 to 8"
          // Client request: Daisy Garden Dress sits at the end of this row.
          products={[...inCategory("dresses")].sort(
            (a, b) => Number(a.slug === "daisy-garden-dress") - Number(b.slug === "daisy-garden-dress")
          )}
          href="/categories/dresses"
          hrefLabel="All dresses"
        />

        <EditorialBanner banner={design.banner} />

        <FabricStory image={design.fabricImage} />

        <ProductRail
          title="Matching sets for boys"
          subtitle="Polo sets and cargo sets, coordinated for you"
          products={[...inCategory("polo-sets").slice(0, 5), ...inCategory("cargo-sets").slice(0, 5)]}
          href="/categories/boys"
          hrefLabel="All boys"
        />

        <div className="py-6 sm:py-8">
          <StoryBand image={design.storyImage} />
        </div>

        <ProductRail
          title="New in"
          subtitle="Fresh prints, just landed"
          products={newest.items}
          href="/products?sort=newest"
          hrefLabel="See what's new"
        />
      </div>

      <DynamicSectionRenderer sections={enabled} categories={categories} featuredProducts={featured.items} />

      <div className="store-container">
        <KidsFaq />
        <SizingHelp whatsappHref={whatsapp ? whatsappHref(whatsapp) : undefined} />
      </div>
    </div>
  );
}
