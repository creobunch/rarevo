import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { HomepageSection, Product } from "@/types/database";
import { defaultThemeConfig, type PromoBanner, type PromoRow } from "@/theme/theme.config";
import { formatPrice } from "@/lib/config/store.config";
import { priceBreakdown } from "@/lib/commerce/merchandising";
import { effectivePrice } from "@/lib/commerce/selling-rules";
import { SafeImage } from "../ProductImage";
import { BrandMark } from "../BrandMark";
import { HeroCarousel } from "./HeroCarousel";
import { heroSlidesToDesign } from "@/theme/home-design";

/*
 * Homepage bands in the Cedar Cosmetics arrangement: a rounded hero with a
 * reassurance ticker along its foot, a moving row of brand tiles,
 * full-width photographic banners with copy laid over them between the
 * product rails, and a pair of half-width banners. Copy and
 * imagery come from the theme's `home` block; a hero configured in the admin
 * homepage sections takes precedence over it.
 */

const home = defaultThemeConfig.home;

export function HomeHero({ section }: { section?: HomepageSection }) {
  const content = section?.content || {};
  const hero = {
    ...home.hero,
    eyebrow: content.badge || home.hero.eyebrow,
    title: section?.title || home.hero.title,
    subtitle: section?.subtitle || home.hero.subtitle,
    ctaText: content.ctaText || home.hero.ctaText,
    href: content.ctaLink || home.hero.href,
    image: section?.image_url || home.hero.image,
  };

  // Artwork carries its own copy, so the slider only applies to the theme's
  // hero; a hero set up in the admin brings a plain photograph and live text.
  const slides = section ? undefined : home.hero.slides;
  if (slides && slides.length > 0) {
    return (
      <section className="overflow-hidden rounded-brand-lg bg-brand-ivory" aria-label="Featured">
        <h1 className="sr-only">{hero.title}</h1>
        <HeroCarousel slides={heroSlidesToDesign(slides)} />
        <Ticker items={home.ticker} />
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-brand-lg bg-brand-ivory" aria-label="Featured">
      <div className="relative flex flex-col lg:min-h-[470px] lg:flex-row lg:items-center">
        {/* Photograph on the right, fading into the ivory behind the copy; on
            phones it sits above the copy instead, so no text crosses a face. */}
        <div className="relative h-64 sm:h-80 lg:absolute lg:inset-0 lg:left-[38%] lg:h-auto">
          <SafeImage
            priority
            src={hero.image}
            alt={home.hero.imageAlt}
            sizes="(max-width: 1024px) 100vw, 62vw"
            className="object-cover object-[center_30%]"
          />
          <div className="absolute inset-0 hidden bg-gradient-to-r from-brand-ivory via-transparent via-25% to-transparent lg:block" />
        </div>

        <div className="relative z-10 max-w-xl px-6 py-8 sm:px-12 sm:py-10 lg:px-[70px] lg:py-16">
          {hero.eyebrow && (
            <p className="mb-3 text-xs font-medium uppercase tracking-[0.2em] text-brand-primary">
              {hero.eyebrow}
            </p>
          )}
          <h1 className="text-[34px] font-medium leading-[1.12] tracking-tight text-brand-ink sm:text-5xl lg:text-[56px]">
            {hero.title}
          </h1>
          {hero.subtitle && (
            <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-muted-ink sm:text-base">
              {hero.subtitle}
            </p>
          )}
          <Link href={hero.href} className="btn-pill-dark mt-7 px-6 py-3">
            {hero.ctaText}
          </Link>
        </div>
      </div>

      <Ticker items={home.ticker} />
    </section>
  );
}

/**
 * The reassurance strip along the hero's foot: a slow marquee at every width,
 * a small dot between points. It pauses under the pointer, stops for
 * reduced motion (globals.css), and screen readers get the list once.
 */
function Ticker({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <div className="group overflow-hidden bg-brand-secondary text-brand-ivory">
      <div
        className="flex w-max animate-marquee py-3 text-[13px] tracking-wide group-hover:[animation-play-state:paused] sm:text-sm"
        style={{ animationDuration: `${items.length * 6}s` }}
        aria-hidden="true"
      >
        {[...items, ...items].map((item, index) => (
          <span key={index} className="flex items-center gap-6 pr-6">
            <span aria-hidden="true" className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-coral" />
            <span className="whitespace-nowrap">{item}</span>
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Brand tiles with each house's logo: every brand the catalog stocks, gliding
 * left to right in an endless marquee that pauses under the pointer or
 * keyboard focus. The second copy of the row exists only to close the loop,
 * so it is hidden from assistive tech and the tab order. For reduced motion
 * the row stands still and scrolls by hand instead. Logos come from the
 * theme's `brandLogos`; a brand without one shows its name in type.
 */
export function BrandStrip({ brands }: { brands: { name: string; count: number }[] }) {
  if (brands.length === 0) return null;
  const logos = defaultThemeConfig.brandLogos;
  const row = (copy: boolean) => (
    <ul className={`flex gap-3 pr-3 sm:gap-5 sm:pr-5 ${copy ? "motion-reduce:hidden" : ""}`} aria-hidden={copy || undefined}>
      {brands.map((brand) => (
        <li key={brand.name} className="w-[150px] flex-shrink-0 sm:w-[170px]">
          <Link
            href={`/products?brand=${encodeURIComponent(brand.name)}`}
            aria-label={brand.name}
            tabIndex={copy ? -1 : undefined}
            className="flex h-[92px] items-center justify-center rounded-brand-lg border border-brand-border bg-white px-4 text-center transition-[border-color,box-shadow] hover:border-brand-primary hover:shadow-lift"
          >
            <span className="flex h-12 w-full items-center justify-center">
              <BrandMark name={brand.name} logo={logos[brand.name]} loading="eager" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label="Shop by brand" className="py-4 sm:py-6">
      <div className="group -mx-4 overflow-hidden py-1 [mask-image:linear-gradient(to_right,transparent,black_4%,black_96%,transparent)] motion-reduce:overflow-x-auto sm:-mx-6 lg:mx-0">
        <div
          className="flex w-max animate-marquee-reverse group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none"
          style={{ animationDuration: `${brands.length * 3}s` }}
        >
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}

/** Tall photographic tiles, one per category, titled along the foot. */
export function CategoryTiles({ tiles }: { tiles: PromoBanner[] }) {
  return (
    <section className="pb-8 sm:pb-12" aria-label="Shop by category">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <Link
              href={tile.href}
              className="group relative flex aspect-[4/3] items-end overflow-hidden rounded-brand-lg sm:aspect-[4/5]"
            >
              <SafeImage
                src={tile.image}
                alt=""
                sizes="(max-width: 640px) 100vw, 33vw"
                className="object-cover object-[center_35%] transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-ink/75 via-brand-ink/20 via-35% to-transparent" />
              <div className="relative z-10 flex w-full items-end justify-between gap-3 p-5 sm:p-6">
                <h2 className="text-2xl font-semibold text-brand-ivory [text-shadow:0_1px_14px_rgb(0_0_0/0.3)]">
                  {tile.title}
                </h2>
                <span className="btn-pill-light shrink-0">{tile.ctaText}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A titled row of round photographs, each linking somewhere: the fragrance
 * families, or a department's categories. Scrolls sideways on phones. On
 * hover the circle lifts and takes a rose ring, and its label turns rose.
 */
export function CircleLinks({
  id,
  title,
  items,
}: {
  id: string;
  title: string;
  items: { name: string; href: string; image: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="py-4 sm:py-6" aria-labelledby={id}>
      <div className="mb-4 flex items-center gap-4 sm:mb-6">
        <span className="h-px flex-1 bg-brand-border" aria-hidden="true" />
        <h2 id={id} className="section-title text-center">
          {title}
        </h2>
        <span className="h-px flex-1 bg-brand-border" aria-hidden="true" />
      </div>
      {/* Circles share the row's width (up to 170px each), so ten fit on a
          desktop; below that they scroll. Safe centring keeps the first circle
          reachable when the row overflows. */}
      <ul data-autoscroll className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 pt-2 [justify-content:safe_center] sm:mx-0 sm:gap-5 sm:px-0">
        {items.map((item) => (
          <li key={item.href} className="w-[30%] flex-shrink-0 snap-start sm:w-auto sm:min-w-[96px] sm:max-w-[170px] sm:flex-1">
            <Link href={item.href} className="group flex flex-col items-center gap-3 text-center">
              <span className="relative block aspect-square w-full overflow-hidden rounded-full bg-white shadow-subtle ring-1 ring-brand-border transition-[transform,box-shadow] duration-300 ease-out group-hover:-translate-y-1.5 group-hover:shadow-lift group-hover:ring-2 group-hover:ring-brand-primary motion-reduce:transform-none">
                <SafeImage src={item.image} alt="" sizes="(max-width: 640px) 30vw, 170px" className="object-cover" />
              </span>
              <span className="text-xs font-medium uppercase tracking-[0.12em] text-brand-ink transition-colors group-hover:text-brand-primary sm:text-sm">
                {item.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * A row of four campaign photographs, each a model with one real product, in
 * the manner of the marketplace storefronts' offer tiles: two across on
 * phones, four on wider screens, over a tinted band. Under each picture sit
 * the brand's logo, the tile's line and the product's live price, so the
 * offer shown is always the one the product page charges. A tile whose
 * product is missing or unpublished keeps its picture and links to the row.
 */
export function PromoTiles({
  row,
  products,
}: {
  row: PromoRow;
  products: Map<string, Product>;
}) {
  const logos = defaultThemeConfig.brandLogos;
  const id = `promo-${row.href.replace(/\W+/g, "-")}`;
  return (
    <section className="py-4 sm:py-6" aria-labelledby={id}>
      <div className="rounded-brand-lg bg-brand-tint px-3 py-6 sm:px-6 sm:py-8">
        <div className="mb-5 flex items-center gap-4 sm:mb-7">
          <span className="h-px flex-1 bg-brand-primary/25" aria-hidden="true" />
          <div className="text-center">
            {row.eyebrow && (
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-brand-primary sm:text-xs">{row.eyebrow}</p>
            )}
            <h2 id={id} className="section-title mt-1 text-center">
              {row.title}
            </h2>
          </div>
          <span className="h-px flex-1 bg-brand-primary/25" aria-hidden="true" />
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {row.tiles.map((tile) => {
            const product = products.get(tile.product);
            const effective = product ? effectivePrice(product) : null;
            const pricing = effective ? priceBreakdown(effective.price, effective.compareAtPrice) : null;
            const brand = product?.brand || tile.brand;
            return (
              <li key={tile.product}>
                <Link
                  href={product ? `/products/${product.slug}` : row.href}
                  className="group flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
                >
                  <span className="relative block aspect-[3/4] overflow-hidden">
                    <SafeImage
                      src={tile.image}
                      alt={tile.alt}
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="object-cover object-[center_30%] transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    {pricing?.hasDiscount && (
                      <span className="absolute left-2 top-2 rounded-full bg-brand-primary px-2.5 py-1 text-[11px] font-semibold text-white sm:left-3 sm:top-3 sm:text-xs">
                        {pricing.discountPercent}% off
                      </span>
                    )}
                  </span>
                  <span className="flex flex-1 flex-col items-center px-2 pb-4 pt-3 text-center sm:px-4">
                    <span className="flex h-6 w-full items-center justify-center sm:h-7">
                      <BrandMark name={brand} logo={logos[brand]} />
                    </span>
                    <span className="mt-2 text-[13px] font-semibold leading-snug text-brand-ink sm:text-base">{tile.title}</span>
                    {pricing && (
                      <span className="mt-1 flex flex-wrap items-baseline justify-center gap-x-2 text-[13px] sm:text-sm">
                        <span className="font-semibold text-brand-primary">{formatPrice(pricing.price)}</span>
                        {pricing.hasDiscount && (
                          <span className="text-brand-muted-ink line-through">{formatPrice(pricing.compareAtPrice!)}</span>
                        )}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 text-center">
          <Link href={row.href} className="btn-pill-dark px-6 py-3">
            {row.ctaText} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Pair of cards for the store's services (wholesale, sourcing on request):
 * copy on the left over the tint, which fades into the card's photograph on
 * the right.
 */
export function ServiceCards({ cards }: { cards: NonNullable<typeof home.services> }) {
  return (
    <section className="grid gap-4 py-8 sm:grid-cols-2 sm:gap-5 sm:py-12" aria-label="Services">
      {cards.map((card) => (
        <Link
          key={card.href}
          href={card.href}
          className="group relative isolate flex flex-col items-start overflow-hidden rounded-brand-lg bg-brand-tint px-6 py-7 transition-shadow hover:shadow-lift sm:px-10 sm:py-10"
        >
          {card.image && (
            <>
              <SafeImage
                src={card.image}
                alt=""
                sizes="(max-width: 640px) 100vw, 50vw"
                className="-z-10 object-cover object-right transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-tint from-35% via-brand-tint/80 via-55% to-brand-tint/0" />
            </>
          )}
          {card.eyebrow && (
            <span className="mb-4 inline-flex rounded-full bg-brand-coral px-4 py-1.5 text-sm text-brand-ink">
              {card.eyebrow}
            </span>
          )}
          <h2 className="max-w-[12ch] text-2xl font-medium sm:max-w-[16ch] leading-tight text-brand-ink sm:text-[32px]">{card.title}</h2>
          {/* Phones show the title and button only; over the photo the longer
              line would run into the picture. */}
          {card.subtitle && (
            <p className="mt-3 hidden max-w-[28ch] text-[15px] leading-relaxed text-brand-muted-ink sm:block">{card.subtitle}</p>
          )}
          <span className="btn-pill-dark mt-6 px-6 py-3">
            {card.ctaText} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      ))}
    </section>
  );
}

/**
 * Full-width photograph with centred copy. A dark photograph gets ivory copy
 * over a wash that is darkest behind the words; a light one (`tone: "light"`,
 * products at the sides of a pale wall) gets dark copy and no wash. With a
 * `mobileImage`, phones get that portrait picture with the copy at its top
 * instead of a crop of the wide one, and the subtitle waits for wider screens
 * so the copy stays clear of the products.
 */
export function StoryBanner({ banner }: { banner: PromoBanner }) {
  const light = banner.tone === "light";
  const portrait = Boolean(banner.mobileImage);
  const shadow = light ? "" : "[text-shadow:0_1px_12px_rgb(0_0_0/0.35)]";
  return (
    <section className="py-4 sm:py-6" aria-label={banner.title}>
      <Link
        href={banner.href}
        className={`group relative flex justify-center overflow-hidden rounded-brand-lg text-center sm:aspect-[16/9] sm:items-center sm:pt-0 lg:aspect-[21/9] ${
          portrait ? "aspect-[4/5] items-start pt-[9%]" : "aspect-[4/3] items-center"
        }`}
      >
        <SafeImage
          src={banner.image}
          alt=""
          sizes="100vw"
          className={`object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${portrait ? "hidden sm:block" : ""}`}
        />
        {banner.mobileImage && (
          <SafeImage src={banner.mobileImage} alt="" sizes="100vw" className="object-cover sm:hidden" />
        )}
        {!light && (
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_60%_at_center,rgb(35_31_32/0.55),rgb(35_31_32/0.1))]" />
        )}
        {/* A light picture keeps its products close, so its copy holds to the
            clear middle; a dark one has the wash and room for one-line titles. */}
        <div className={`relative z-10 px-6 ${light ? "max-w-sm" : "max-w-3xl"}`}>
          {banner.eyebrow && (
            <span className={`text-sm uppercase tracking-[0.2em] ${light ? "font-medium text-brand-primary" : `text-brand-ivory ${shadow}`}`}>
              {banner.eyebrow}
            </span>
          )}
          <h2
            className={`mt-2 text-[28px] font-semibold leading-tight sm:mt-3 sm:text-[44px] sm:leading-[1.15] ${
              light ? "text-brand-primary-hover" : `text-brand-ivory ${shadow}`
            }`}
          >
            {banner.title}
          </h2>
          {banner.subtitle && (
            <p
              className={`mx-auto mt-2 text-sm leading-relaxed sm:mt-4 sm:block sm:text-[15px] ${portrait ? "hidden" : ""} ${light ? "max-w-xs" : "max-w-md"} ${
                light ? "text-brand-muted-ink" : `text-brand-ivory ${shadow}`
              }`}
            >
              {banner.subtitle}
            </p>
          )}
          <span className={`mt-5 sm:mt-7 ${light ? "btn-pill-dark px-6 py-3" : "btn-pill-light"}`}>{banner.ctaText}</span>
        </div>
      </Link>
    </section>
  );
}

/**
 * Two half-width banners, as at the foot of Cedar's page. Copy is centred over an even
 * wash, or, when a banner sets `copySide` because its subject (a model)
 * stands on the other side, sits on that side over a wash that clears
 * towards the subject. Titles are sized to the banner so they hold one line.
 */
export function DuoBanners({
  banners = home.duo,
  label = "Collections",
  className = "py-4 sm:py-6",
}: {
  banners?: PromoBanner[];
  label?: string;
  className?: string;
}) {
  return (
    <section className={`grid gap-4 sm:grid-cols-2 sm:gap-5 ${className}`} aria-label={label}>
      {banners.map((banner) => {
        const side = banner.copySide;
        return (
          <Link
            key={banner.href}
            href={banner.href}
            className={`group relative flex aspect-[16/9] items-center overflow-hidden rounded-brand-lg [container-type:inline-size] sm:aspect-[2/1] ${
              side === "left" ? "justify-start text-left" : side === "right" ? "justify-end text-right" : "justify-center text-center"
            }`}
          >
            <SafeImage
              src={banner.image}
              alt=""
              sizes="(max-width: 640px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div
              className={`absolute inset-0 ${
                side === "left"
                  ? "bg-gradient-to-r from-brand-ink/55 via-brand-ink/20 via-50% to-transparent"
                  : side === "right"
                    ? "bg-gradient-to-l from-brand-ink/55 via-brand-ink/20 via-50% to-transparent"
                    : "bg-brand-ink/40"
              }`}
            />
            <div className={`relative z-10 ${side ? "px-[6cqw]" : "px-6"}`}>
              <h2 className="whitespace-nowrap text-[max(20px,4.5cqw)] font-semibold leading-tight text-brand-ivory [text-shadow:0_1px_14px_rgb(0_0_0/0.3)]">
                {banner.title}
              </h2>
              <span className="btn-pill-light mt-[max(12px,3cqw)] shadow-lift">{banner.ctaText}</span>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
