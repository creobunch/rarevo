import React from "react";
import Link from "next/link";
import { ArrowRight, Gift, Truck } from "lucide-react";
import type { Product } from "@/types/database";
import type { StorefrontOffer } from "@/services/storefront.service";
import { defaultThemeConfig, type OfferContent, type SpotlightItem, type SpotlightSection } from "@/theme/theme.config";
import { formatPrice } from "@/lib/config/store.config";
import { priceBreakdown } from "@/lib/commerce/merchandising";
import { effectivePrice } from "@/lib/commerce/selling-rules";
import { fragranceOf } from "@/lib/catalog/fragrance";
import { SafeImage } from "../ProductImage";
import { BrandMark } from "../BrandMark";
import { CopyCode } from "./CopyCode";
import { Glare, Sparkles } from "./Sparkles";

/*
 * Homepage bands in the manner of the marketplace storefronts: offer banners
 * drawn in code rather than artwork, budget tiles, brand offers and grids of
 * styled product still lifes. Every number shown (free-delivery amount,
 * coupon value, prices, markdowns, counts) is read from the store's own
 * settings and catalog, so a band with nothing true to say is left out.
 */

/** A whole-number price without its ".00", for display sizes. */
const wholePrice = (amount: number) => formatPrice(amount).replace(/\.00$/, "");

function livePricing(product?: Product) {
  if (!product) return null;
  const effective = effectivePrice(product);
  return priceBreakdown(effective.price, effective.compareAtPrice);
}

/** Centred eyebrow and title between two hairlines, as on the promo rows. */
function SectionHeading({ id, eyebrow, title, light = false }: { id: string; eyebrow?: string; title: string; light?: boolean }) {
  const rule = `h-px flex-1 ${light ? "bg-white/20" : "bg-brand-border"}`;
  return (
    <div className="mb-5 flex items-center gap-4 sm:mb-7">
      <span className={rule} aria-hidden="true" />
      <div className="text-center">
        {eyebrow && (
          <p className={`text-[11px] font-medium uppercase tracking-[0.22em] sm:text-xs ${light ? "text-brand-coral" : "text-brand-primary"}`}>{eyebrow}</p>
        )}
        <h2 id={id} className={`section-title mt-1 text-center ${light ? "!text-white" : ""}`}>
          {title}
        </h2>
      </div>
      <span className={rule} aria-hidden="true" />
    </div>
  );
}

function findOffer(offers: StorefrontOffer[], content?: OfferContent["coupon"]) {
  return content ? offers.find((offer) => offer.code === content.code.trim().toUpperCase()) : undefined;
}

/**
 * Free delivery and a welcome coupon as a pair of graphic banners: a wide
 * rose gradient and a ticket. The delivery amount is the shipping settings'
 * own threshold; the coupon shows only while it is active and promoted.
 */
export function OfferBanners({
  content,
  threshold,
  offers,
}: {
  content: OfferContent;
  threshold: number | null;
  offers: StorefrontOffer[];
}) {
  const delivery = content.freeDelivery && threshold ? content.freeDelivery : null;
  const offer = findOffer(offers, content.coupon);
  if (!delivery && !offer) return null;
  const both = Boolean(delivery && offer);

  return (
    <section aria-label="Offers" className={`grid gap-4 pb-8 sm:gap-5 sm:pb-12 ${both ? "lg:grid-cols-5" : ""}`}>
      {delivery && threshold && (
        <Link
          href={delivery.href}
          className={`group relative isolate flex min-h-[200px] items-center gap-5 overflow-hidden rounded-brand-lg bg-gradient-to-br from-brand-primary-hover via-brand-primary to-brand-coral px-6 py-8 text-white shadow-subtle sm:gap-7 sm:px-10 ${
            both ? "lg:col-span-3" : ""
          }`}
        >
          <span aria-hidden="true" className="absolute -right-16 -top-24 -z-10 h-72 w-72 rounded-full bg-white/10" />
          <span aria-hidden="true" className="absolute -bottom-28 right-28 -z-10 h-60 w-60 rounded-full border border-white/25" />
          <span
            aria-hidden="true"
            className="absolute right-8 top-1/2 -z-10 hidden -translate-y-1/2 select-none text-[118px] font-black leading-none tracking-tight text-transparent [-webkit-text-stroke:1.5px_rgb(255_255_255/0.35)] xl:block"
          >
            FREE
          </span>
          <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/40 backdrop-blur sm:h-20 sm:w-20">
            <Truck className="h-8 w-8 sm:h-10 sm:w-10" aria-hidden="true" />
          </span>
          <span className="flex flex-col items-start">
            <span className="text-xs font-medium uppercase tracking-[0.25em] text-white/85">{delivery.eyebrow}</span>
            <span className="mt-1.5 text-[26px] font-semibold leading-tight sm:text-4xl">
              On orders over {wholePrice(threshold)}
            </span>
            <span className="mt-1.5 text-sm text-white/85 sm:text-[15px]">{delivery.subtitle}</span>
            <span className="btn-pill-light mt-4">
              {delivery.ctaText} <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </span>
          <Sparkles
            points={[
              { left: "46%", top: "16%", size: 14 },
              { left: "58%", top: "70%", size: 10 },
              { left: "88%", top: "12%", size: 18 },
              { left: "70%", top: "40%", size: 8 },
            ]}
          />
          <Glare />
        </Link>
      )}

      {offer && content.coupon && (
        <div
          className={`relative isolate flex min-h-[200px] flex-col items-center justify-center overflow-hidden rounded-brand-lg bg-gradient-to-br from-brand-tint via-brand-surface to-brand-50 px-8 py-8 text-center ring-1 ring-brand-border ${
            both ? "lg:col-span-2" : ""
          }`}
        >
          {/* Ticket: a dashed inner edge and a notch cut from each side. */}
          <span aria-hidden="true" className="pointer-events-none absolute inset-3 rounded-brand border-2 border-dashed border-brand-primary/25" />
          <span aria-hidden="true" className="absolute -left-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-brand-surface ring-1 ring-brand-border" />
          <span aria-hidden="true" className="absolute -right-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-brand-surface ring-1 ring-brand-border" />
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-brand-primary">{content.coupon.eyebrow}</p>
          <p className="mt-1 bg-gradient-to-r from-brand-primary-hover via-brand-primary to-brand-coral bg-clip-text text-[40px] font-bold leading-none text-transparent sm:text-5xl">
            {offer.description}
          </p>
          <p className="mt-2 text-sm text-brand-muted-ink">{content.coupon.subtitle}</p>
          <CopyCode
            code={offer.code}
            className="mt-4 border-brand-primary bg-white text-brand-primary-hover hover:bg-brand-primary hover:text-white"
          />
          <Sparkles
            className="text-brand-coral"
            points={[
              { left: "12%", top: "18%", size: 16 },
              { left: "84%", top: "22%", size: 12 },
              { left: "78%", top: "74%", size: 18 },
              { left: "18%", top: "72%", size: 10 },
            ]}
          />
          <Glare className="via-white/30" delay={2} />
        </div>
      )}
    </section>
  );
}

/** The welcome coupon again as a slim dark band, lower down the page. */
export function CouponStrip({ content, offers }: { content: OfferContent; offers: StorefrontOffer[] }) {
  const offer = findOffer(offers, content.coupon);
  if (!offer || !content.coupon) return null;
  return (
    <section className="py-4 sm:py-6" aria-label={content.coupon.eyebrow}>
      <div className="relative isolate flex flex-col items-center justify-between gap-4 overflow-hidden rounded-brand-lg bg-wine px-6 py-5 text-center sm:flex-row sm:px-10 sm:text-left">
        <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-4">
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/30">
            <Gift className="h-6 w-6" aria-hidden="true" />
          </span>
          <p>
            <span className="block text-xs uppercase tracking-[0.25em] text-white/75">{content.coupon.eyebrow}</span>
            <span className="text-xl font-semibold sm:text-2xl">{offer.description}</span>
            <span className="ml-2 text-sm text-white/80">{content.coupon.subtitle.toLowerCase()}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-white/80">Use code</span>
          <CopyCode code={offer.code} className="border-white/70 text-white hover:bg-white hover:text-brand-ink" />
        </div>
        <Sparkles
          points={[
            { left: "38%", top: "20%", size: 10 },
            { left: "52%", top: "62%", size: 14 },
            { left: "66%", top: "18%", size: 8 },
          ]}
        />
        <Glare className="via-white/30" delay={1} />
      </div>
    </section>
  );
}

/** Four gradient finishes for the budget tiles, all from the brand tokens. */
const BUDGET_TONES = [
  "from-brand-tint to-brand-200 text-brand-primary-hover",
  "from-brand-primary to-brand-rose text-white",
  "from-brand-coral to-brand-300 text-brand-ink",
  "from-brand-ink to-brand-primary-hover text-white",
];

/**
 * "Shop by budget": a graphic tile per price ceiling with how many products
 * sit under it, linking to the catalog filtered to that range.
 */
export function BudgetTiles({
  eyebrow,
  title,
  tiles,
}: {
  eyebrow?: string;
  title: string;
  tiles: { ceiling: number; count: number }[];
}) {
  if (tiles.length === 0) return null;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="shop-by-budget">
      <SectionHeading id="shop-by-budget" eyebrow={eyebrow} title={title} />
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {tiles.map((tile, index) => (
          <li key={tile.ceiling} className="[container-type:inline-size]">
            <Link
              href={`/products?price=0-${tile.ceiling}`}
              className={`group relative isolate flex aspect-[4/3] flex-col justify-between overflow-hidden rounded-brand-lg bg-gradient-to-br p-[7cqw] shadow-subtle transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none sm:aspect-[5/4] ${
                BUDGET_TONES[index % BUDGET_TONES.length]
              }`}
            >
              <span aria-hidden="true" className="absolute -right-[18cqw] -top-[18cqw] -z-10 h-[62cqw] w-[62cqw] rounded-full border-[3cqw] border-current opacity-10" />
              <span>
                <span className="block text-[6.5cqw] font-medium uppercase tracking-[0.2em] opacity-80">Under</span>
                <span className="block text-[17cqw] font-bold leading-[1.05] tracking-tight">{wholePrice(tile.ceiling)}</span>
              </span>
              <span className="flex items-center justify-between">
                <span className="rounded-full bg-white/25 px-[4cqw] py-[1.5cqw] text-[5.5cqw] font-medium ring-1 ring-white/30 backdrop-blur">
                  {tile.count} picks
                </span>
                <span className="flex h-[13cqw] w-[13cqw] items-center justify-center rounded-full bg-white/25 ring-1 ring-white/30 transition-transform group-hover:translate-x-1">
                  <ArrowRight className="h-[6cqw] w-[6cqw]" aria-hidden="true" />
                </span>
              </span>
              <Sparkles
                className="text-current opacity-60"
                points={[
                  { left: "62%", top: "38%", size: 12 },
                  { left: "80%", top: "56%", size: 8 },
                ]}
              />
              <Glare delay={index * 0.9} className="via-white/30" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Brands with their largest live markdown, as logo cards with an "up to"
 * ribbon: the percentage is the deepest real compare-at saving among the
 * brand's products today.
 */
export function BrandDeals({
  eyebrow,
  title,
  deals,
}: {
  eyebrow?: string;
  title: string;
  deals: { brand: string; percent: number; count: number }[];
}) {
  if (deals.length === 0) return null;
  const logos = defaultThemeConfig.brandLogos;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="brand-deals">
      <div className="relative isolate overflow-hidden rounded-brand-lg bg-gradient-to-br from-brand-tint via-brand-surface to-brand-50 px-3 py-6 sm:px-6 sm:py-8">
        <Sparkles
          className="text-brand-primary/40"
          points={[
            { left: "6%", top: "10%", size: 14 },
            { left: "92%", top: "8%", size: 18 },
            { left: "50%", top: "4%", size: 8 },
          ]}
        />
        <SectionHeading id="brand-deals" eyebrow={eyebrow} title={title} />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-5">
          {deals.map((deal) => (
            <li key={deal.brand}>
              <Link
                href={`/products?brand=${encodeURIComponent(deal.brand)}`}
                className="group flex h-full flex-col items-center gap-3 rounded-brand-lg bg-white px-3 pb-4 pt-5 text-center shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift hover:ring-brand-primary motion-reduce:transform-none"
              >
                <span className="flex h-12 w-full items-center justify-center px-2 sm:h-14">
                  <BrandMark name={deal.brand} logo={logos[deal.brand]} />
                </span>
                <span className="relative overflow-hidden rounded-full bg-gradient-to-r from-brand-primary to-brand-coral px-3.5 py-1 text-xs font-semibold text-white sm:text-sm">
                  Up to {deal.percent}% off
                  <Glare className="via-white/40" />
                </span>
                <span className="text-xs text-brand-muted-ink">{deal.count} products</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The price line under a still life: live price, struck-through compare-at. */
function PriceLine({ product }: { product?: Product }) {
  const pricing = livePricing(product);
  if (!pricing) return null;
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 text-sm sm:text-base">
      <span className="font-semibold text-brand-primary">{formatPrice(pricing.price)}</span>
      {pricing.hasDiscount && <span className="text-brand-muted-ink line-through">{formatPrice(pricing.compareAtPrice!)}</span>}
    </span>
  );
}

function DiscountBadge({ product }: { product?: Product }) {
  const pricing = livePricing(product);
  if (!pricing?.hasDiscount) return null;
  return (
    <span className="absolute left-2 top-2 z-10 rounded-full bg-brand-primary px-2.5 py-1 text-[11px] font-semibold text-white sm:left-3 sm:top-3 sm:text-xs">
      {pricing.discountPercent}% off
    </span>
  );
}

function itemHref(item: SpotlightItem, product: Product | undefined, fallback: string) {
  return product ? `/products/${product.slug}` : fallback;
}

/**
 * Skincare still lifes as a bento: the first one large with a frosted caption
 * beside its product, four small cards beside it with the caption under the
 * picture, so no caption covers a product. Each names the brand, what is in
 * it and the live price. Two across on phones, the large one full width.
 */
export function IngredientBento({ section, products }: { section: SpotlightSection; products: Map<string, Product> }) {
  const logos = defaultThemeConfig.brandLogos;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="ingredient-spotlight">
      <SectionHeading id="ingredient-spotlight" eyebrow={section.eyebrow} title={section.title} />
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
        {section.items.map((item, index) => {
          const product = products.get(item.product);
          const brand = product?.brand || item.brand;
          const href = itemHref(item, product, section.href);
          if (index === 0) {
            return (
              <li key={item.product} className="col-span-2 lg:row-span-2">
                {/* Below lg the details sit under the photo so they never cover
                    the product; on wide screens they float over its corner. */}
                <Link
                  href={href}
                  className="group relative flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border"
                >
                  <span className="relative block aspect-square overflow-hidden lg:absolute lg:inset-0 lg:aspect-auto">
                    <SafeImage
                      quality={90}
                      src={item.image}
                      alt={item.alt}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <DiscountBadge product={product} />
                  </span>
                  <span className="relative flex flex-col gap-1 p-4 text-left sm:p-5 lg:absolute lg:bottom-5 lg:left-5 lg:max-w-[52%] lg:rounded-brand lg:bg-white/85 lg:shadow-subtle lg:ring-1 lg:ring-white/60 lg:backdrop-blur-md">
                    {/* Multiply drops a logo file's white box onto the frosted card. */}
                    <span className="flex h-9 w-36 items-center sm:h-11 sm:w-44">
                      <BrandMark name={brand} logo={logos[brand]} className="mix-blend-multiply" />
                    </span>
                    <span className="text-base font-semibold leading-snug text-brand-ink sm:text-xl">{item.title}</span>
                    <span className="hidden text-sm text-brand-muted-ink sm:block">{item.story}</span>
                    <PriceLine product={product} />
                    <span className="mt-1 hidden items-center gap-1 text-sm font-medium text-brand-primary sm:inline-flex">
                      Shop now <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          }
          return (
            <li key={item.product}>
              <Link
                href={href}
                className="group flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
              >
                <span className="relative block aspect-square overflow-hidden">
                  <SafeImage
                    quality={90}
                    src={item.image}
                    alt={item.alt}
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <DiscountBadge product={product} />
                </span>
                <span className="flex flex-1 flex-col gap-0.5 px-3 pb-3.5 pt-3">
                  <span className="flex h-5 items-center">
                    <BrandMark name={brand} logo={logos[brand]} />
                  </span>
                  <span className="text-[13px] font-semibold leading-snug text-brand-ink sm:text-sm">{item.title}</span>
                  <span className="hidden text-xs text-brand-muted-ink sm:line-clamp-1">{item.story}</span>
                  <PriceLine product={product} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 text-center">
        <Link href={section.href} className="btn-pill-dark px-6 py-3">
          {section.ctaText} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}

/**
 * Perfume still lifes as tall cards, each with a caption under the picture
 * that names one top, heart and base note from the product's own scent
 * profile. They
 * slide sideways on phones and sit three across on wider screens.
 */
export function ScentStories({ section, products }: { section: SpotlightSection; products: Map<string, Product> }) {
  const logos = defaultThemeConfig.brandLogos;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="scent-stories">
      <SectionHeading id="scent-stories" eyebrow={section.eyebrow} title={section.title} />
      <ul data-autoscroll className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0">
        {section.items.map((item) => {
          const product = products.get(item.product);
          const brand = product?.brand || item.brand;
          const scent = product ? fragranceOf(product) : {};
          const notes = [scent.top?.[0], scent.middle?.[0], scent.base?.[0]].filter((note): note is string => Boolean(note));
          return (
            <li key={item.product} className="w-[78%] flex-shrink-0 snap-start sm:w-auto">
              <Link
                href={itemHref(item, product, section.href)}
                className="group flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
              >
                <span className="relative block aspect-[4/5] overflow-hidden">
                  <SafeImage
                    quality={90}
                    src={item.image}
                    alt={item.alt}
                    sizes="(max-width: 640px) 80vw, 33vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <DiscountBadge product={product} />
                </span>
                <span className="flex flex-1 flex-col gap-1 p-4">
                  <span className="flex h-6 items-center">
                    <BrandMark name={brand} logo={logos[brand]} />
                  </span>
                  <span className="text-lg font-semibold leading-snug text-brand-ink">{item.title}</span>
                  <span className="text-sm text-brand-muted-ink">{item.story}</span>
                  {notes.length > 0 && (
                    <span className="mt-1 flex flex-wrap gap-1.5" aria-label="Key notes">
                      {notes.map((note) => (
                        <span key={note} className="rounded-full bg-brand-tint px-2.5 py-0.5 text-[11px] font-medium text-brand-primary-hover">
                          {note}
                        </span>
                      ))}
                    </span>
                  )}
                  <PriceLine product={product} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 text-center">
        <Link href={section.href} className="btn-pill-dark px-6 py-3">
          {section.ctaText} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
