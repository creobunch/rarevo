import React from "react";
import { toPublicProducts } from "@/lib/catalog/public-product";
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
  ConciergeHelp,
  CraftStory,
  EditorialBanner,
  MembersBand,
  PromiseStrip,
  RarevoFaq,
  RoomTiles,
  StoryBand,
  VipSplit,
} from "@/components/storefront/rarevo/RarevoSections";
import { isMembersOnly } from "@/lib/commerce/members";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { flattenCategoryTree, withDescendantIds } from "@/lib/catalog/categories";

export const revalidate = 60; // ISR revalidation

export const metadata: Metadata = {
  title: { absolute: "Rarevo | Premium Furniture Showroom in Palakkad, Kerala" },
  description:
    "Rarevo is a premium furniture showroom in Palakkad, Kerala. Shop corner sofas, sofa sets, recliners and accent chairs online, book a private showroom visit, or join the members' lounge.",
  alternates: { canonical: canonicalUrl("/") },
};

/**
 * Homepage, ordered the way people buy furniture: the mood and a route into
 * each room first; what is loved and what is new; the reasons to trust the
 * craft; then the personal side of Rarevo (private visits, the members'
 * lounge) and someone to ask. Sections with nothing true to show render
 * nothing.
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

  const publicPieces = (items: typeof catalog.items) => items.filter((p) => !isMembersOnly(p));
  const membersPieces = catalog.items.filter((p) => isMembersOnly(p));

  return (
    <div className="w-full pb-8 pt-4 sm:pt-6">
      <div className="store-container">
        <section className="overflow-hidden rounded-brand-xl bg-brand-muted" aria-label="Featured">
          <h1 className="sr-only">Rarevo: premium furniture from our Palakkad showroom</h1>
          <HeroCarousel slides={design.slides} />
        </section>
        <PromiseStrip lines={design.ticker} />

        <RoomTiles counts={counts} tiles={design.categories} />

        <RecentlyViewed />

        <ProductRail
          title="Most-loved pieces"
          subtitle="The pieces our clients choose most often"
          products={publicPieces(bestSellers.length ? bestSellers : featured.items.length ? featured.items : catalog.items).slice(0, 10)}
          href="/products?sort=bestselling"
          hrefLabel="Shop all"
        />

        <VipSplit cards={design.split} />

        <ProductRail
          title="Corner sofas"
          subtitle="Generous L-shaped seating for the whole family"
          products={publicPieces(inCategory("corner-sofas"))}
          href="/categories/corner-sofas"
          hrefLabel="All corner sofas"
        />

        <EditorialBanner banner={design.banner} />

        <CraftStory image={design.fabricImage} />

        <ProductRail
          title="Recliners and sofa sets"
          subtitle="Sink in, or furnish the whole room at once"
          products={[...publicPieces(inCategory("recliners")).slice(0, 5), ...publicPieces(inCategory("sofa-sets")).slice(0, 5)]}
          href="/products"
          hrefLabel="Shop all"
        />

        {membersPieces.length > 0 && (
          <ProductRail
            title="From the members' collection"
            subtitle="Rare pieces reserved for Rarevo VIP members"
            products={membersPieces}
            href="/members"
            hrefLabel="The members' lounge"
          />
        )}

        <div className="py-6 sm:py-10">
          <StoryBand image={design.storyImage} />
        </div>

        <ProductRail
          title="New in the showroom"
          subtitle="The latest pieces to arrive"
          products={newest.items}
          href="/products?sort=newest"
          hrefLabel="See what's new"
        />

        <MembersBand />
      </div>

      <DynamicSectionRenderer sections={enabled} categories={categories} featuredProducts={toPublicProducts(featured.items)} />

      <div className="store-container">
        <RarevoFaq />
        <ConciergeHelp whatsappHref={whatsapp ? whatsappHref(whatsapp, "Hello Rarevo, I would like help choosing furniture.") : undefined} />
      </div>
    </div>
  );
}
