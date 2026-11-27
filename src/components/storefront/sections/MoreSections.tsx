import React from "react";
import Link from "next/link";
import { ArrowRight, Lock, MessageCircle, Package, ShieldCheck, Sparkles as SparklesIcon, Truck } from "lucide-react";
import type { Product } from "@/types/database";
import { defaultThemeConfig, type HomeContent } from "@/theme/theme.config";
import { formatPrice } from "@/lib/config/store.config";
import { priceBreakdown } from "@/lib/commerce/merchandising";
import { effectivePrice } from "@/lib/commerce/selling-rules";
import { fragranceOf } from "@/lib/catalog/fragrance";
import { SafeImage } from "../ProductImage";
import { BrandMark } from "../BrandMark";
import { NewsletterSignup } from "../NewsletterSignup";
import { Glare, Sheen, Sparkles } from "./Sparkles";

/*
 * Editorial homepage bands after the marketplace and boutique references:
 * a perfume with its notes pinned around it, a five-step skincare routine,
 * a collage banner, small service banners drawn in code, a row of store
 * promises and a newsletter banner. Prices, notes and counts are the
 * catalog's own; a band whose facts are missing is left out.
 */

type Home = HomeContent;

const wholePrice = (amount: number) => formatPrice(amount).replace(/\.00$/, "");

function price(product?: Product) {
  if (!product) return null;
  const effective = effectivePrice(product);
  return priceBreakdown(effective.price, effective.compareAtPrice);
}

function Heading({ id, eyebrow, title, light = false }: { id: string; eyebrow?: string; title: string; light?: boolean }) {
  const rule = `h-px flex-1 ${light ? "bg-white/20" : "bg-brand-border"}`;
  return (
    <div className="mb-4 flex items-center gap-4 sm:mb-6">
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

/** One pinned note group beside the anatomy picture, with a leader line towards it on wide screens. */
function Callout({ label, notes, side, end = false }: { label: string; notes: string[]; side: "left" | "right"; end?: boolean }) {
  if (notes.length === 0) return null;
  return (
    <div className={`relative ${end ? "text-right" : ""} ${side === "left" ? "lg:pr-16 lg:text-right" : "lg:pl-16 lg:text-left"}`}>
      <span
        aria-hidden="true"
        className={`absolute top-3 hidden h-px w-12 bg-brand-primary/40 lg:block ${side === "left" ? "right-0" : "left-0"}`}
      />
      <span
        aria-hidden="true"
        className={`absolute top-[9px] hidden h-2 w-2 rounded-full bg-brand-primary ring-4 ring-brand-tint lg:block ${
          side === "left" ? "-right-1" : "-left-1"
        }`}
      />
      <p className="text-xs font-medium uppercase tracking-[0.22em] text-brand-primary">{label}</p>
      <p className="mt-1 text-[13px] leading-snug text-brand-ink sm:mt-1.5 sm:text-[15px] sm:leading-relaxed">{notes.join(", ")}</p>
      {/* Narrow screens: a pin from each note group toward the picture,
          down from the two above it and up from the two below. */}
      <span
        aria-hidden="true"
        className={`absolute flex flex-col items-center lg:hidden ${end ? "right-3" : "left-3"} ${
          side === "left" ? "top-full mt-1" : "bottom-full mb-1 flex-col-reverse"
        }`}
      >
        <span className="h-5 w-px bg-brand-primary/40 sm:h-8" />
        <span className="h-2 w-2 rounded-full bg-brand-primary ring-4 ring-brand-tint" />
      </span>
    </div>
  );
}

/**
 * "Anatomy of a scent": a perfume still life in the middle with its top,
 * heart and base notes and its family pinned around it, all read from the
 * product's own scent profile, then its live price and a link to it.
 */
export function ScentAnatomy({ content, product }: { content: NonNullable<Home["anatomy"]>; product?: Product }) {
  if (!product) return null;
  const scent = fragranceOf(product);
  const pricing = price(product);
  const brand = product.brand || content.brand;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="scent-anatomy">
      <Heading id="scent-anatomy" eyebrow={content.eyebrow} title={content.title} />
      <div className="relative isolate overflow-hidden rounded-brand-lg bg-gradient-to-b from-brand-muted via-brand-surface to-brand-tint px-5 py-8 ring-1 ring-brand-border sm:px-10 sm:py-12">
        <Sparkles
          className="text-brand-coral"
          points={[
            { left: "8%", top: "12%", size: 14 },
            { left: "90%", top: "18%", size: 18 },
            { left: "84%", top: "80%", size: 10 },
            { left: "14%", top: "76%", size: 12 },
          ]}
        />
        <div className="grid items-center gap-5 sm:gap-8 lg:grid-cols-[1fr_minmax(0,440px)_1fr] lg:gap-6">
          {/* Phones: the four note groups sit at the picture's corners, two above and two below. */}
          <div className="order-1 grid grid-cols-2 gap-4 lg:grid-cols-1 lg:gap-16">
            <Callout label="Top notes" notes={scent.top ?? []} side="left" />
            <Callout label="Heart notes" notes={scent.middle ?? []} side="left" end />
          </div>
          <Link
            href={`/products/${product.slug}`}
            className="group relative order-2 mx-auto block aspect-square w-[78%] max-w-[440px] sm:w-full overflow-hidden rounded-full shadow-lift ring-8 ring-white/70 lg:order-2"
          >
            <SafeImage
              src={content.image}
              alt={content.alt}
              quality={90}
              sizes="(max-width: 1024px) 90vw, 440px"
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            />
          </Link>
          <div className="order-3 grid grid-cols-2 gap-4 lg:grid-cols-1 lg:gap-16">
            <Callout label="Base notes" notes={scent.base ?? []} side="right" />
            <Callout label="Family" notes={scent.family ? [scent.family] : scent.families ?? []} side="right" end />
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center gap-2 text-center">
          <span className="flex h-10 w-36 items-center justify-center rounded-full bg-white px-4 py-2 shadow-subtle">
            <BrandMark name={brand} logo={defaultThemeConfig.brandLogos[brand]} className="mix-blend-multiply" />
          </span>
          <p className="text-lg font-semibold text-brand-ink sm:text-xl">{product.name}</p>
          {pricing && (
            <p className="flex items-baseline gap-2 text-sm">
              <span className="text-base font-semibold text-brand-primary">{formatPrice(pricing.price)}</span>
              {pricing.hasDiscount && <span className="text-brand-muted-ink line-through">{formatPrice(pricing.compareAtPrice!)}</span>}
              {pricing.hasDiscount && (
                <span className="rounded-full bg-brand-primary px-2 py-0.5 text-[11px] font-semibold text-white">{pricing.discountPercent}% off</span>
              )}
            </p>
          )}
          <Link href={`/products/${product.slug}`} className="btn-pill-dark relative mt-2 overflow-hidden px-6 py-3">
            Shop now <ArrowRight className="h-4 w-4" />
            <Glare delay={1} />
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * A five-step skincare routine: numbered photographs of a featured product
 * per step, each card linking to that step's category, with the featured
 * product's name and live price under the tip. Slides sideways on phones.
 */
export function RoutineSteps({ content, products }: { content: NonNullable<Home["routine"]>; products: Map<string, Product> }) {
  return (
    <section className="py-4 sm:py-6" aria-labelledby="skincare-routine">
      <div className="bg-wine relative isolate overflow-hidden rounded-brand-lg px-3 py-7 sm:px-6 sm:py-9">
        <Heading id="skincare-routine" eyebrow={content.eyebrow} title={content.title} light />
        <ol data-autoscroll className="relative -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:gap-5 sm:px-0 lg:grid lg:grid-cols-5 lg:overflow-visible">
          {/* The thread joining the steps on wide screens. */}
          <span aria-hidden="true" className="absolute left-[10%] right-[10%] top-7 hidden border-t-2 border-dashed border-white/25 lg:block" />
          {content.steps.map((step, index) => {
            const product = products.get(step.product);
            const pricing = price(product);
            return (
              <li key={step.href} className="relative w-[70%] flex-shrink-0 snap-start sm:w-[40%] lg:w-auto">
                <Link
                  href={step.href}
                  className="group flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
                >
                  <span className="relative block aspect-square overflow-hidden">
                    <SafeImage
                      src={step.image}
                      alt={step.alt}
                      quality={90}
                      sizes="(max-width: 1024px) 70vw, 20vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-surface/90 text-sm font-bold text-brand-primary-hover shadow-subtle ring-1 ring-white backdrop-blur">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </span>
                  <span className="flex flex-1 flex-col gap-1 p-4">
                    <span className="text-lg font-semibold text-brand-ink">{step.label}</span>
                    <span className="text-sm leading-snug text-brand-muted-ink">{step.tip}</span>
                    {product && (
                      <span className="mt-auto pt-3 text-xs text-brand-muted-ink">
                        <span className="font-medium text-brand-ink">{product.name}</span>
                        {pricing && <span className="ml-1.5 font-semibold text-brand-primary">{formatPrice(pricing.price)}</span>}
                      </span>
                    )}
                    <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-primary">
                      Shop {step.label.toLowerCase()} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/**
 * A wide editorial banner: copy on a rose tint on the left, a loose collage
 * of three photographs in white frames on the right, with a moving sheen.
 */
export function CollageBanner({ content }: { content: NonNullable<Home["collage"]> }) {
  const [first, second, third] = content.images;
  const frame = "absolute overflow-hidden rounded-brand-lg bg-white p-1.5 shadow-lift ring-1 ring-brand-border transition-transform duration-500";
  return (
    <section className="py-4 sm:py-6" aria-label={content.title}>
      <Link
        href={content.href}
        className="group relative isolate grid overflow-hidden rounded-brand-lg bg-gradient-to-br from-brand-tint via-brand-50 to-brand-100 lg:grid-cols-[1fr_1.1fr]"
      >
        <Sheen />
        <Sparkles
          className="text-brand-primary/50"
          points={[
            { left: "6%", top: "14%", size: 14 },
            { left: "44%", top: "10%", size: 10 },
            { left: "52%", top: "78%", size: 16 },
          ]}
        />
        <div className="relative z-10 px-6 py-9 sm:px-12 sm:py-14">
          {content.eyebrow && <p className="text-xs font-medium uppercase tracking-[0.25em] text-brand-primary">{content.eyebrow}</p>}
          <h2 className="mt-2 max-w-[14ch] text-[32px] font-semibold leading-[1.08] tracking-tight text-brand-primary-hover sm:text-5xl">
            {content.title}
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-brand-muted-ink">{content.subtitle}</p>
          <span className="btn-pill-dark relative mt-7 overflow-hidden px-6 py-3">
            {content.ctaText} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            <Glare delay={0.6} />
          </span>
        </div>
        <div className="relative z-10 h-[300px] sm:h-[380px] lg:h-auto lg:min-h-[420px]">
          {first && (
            <span className={`${frame} left-[6%] top-[10%] h-[78%] w-[36%] -rotate-3 group-hover:-rotate-6`}>
              <span className="relative block h-full w-full overflow-hidden rounded-brand">
                <SafeImage src={first.src} alt={first.alt} quality={90} sizes="(max-width: 1024px) 40vw, 20vw" className="object-cover" />
              </span>
            </span>
          )}
          {second && (
            <span className={`${frame} left-[36%] top-[4%] z-10 h-[62%] w-[34%] rotate-2 group-hover:rotate-0`}>
              <span className="relative block h-full w-full overflow-hidden rounded-brand">
                <SafeImage src={second.src} alt={second.alt} quality={90} sizes="(max-width: 1024px) 40vw, 20vw" className="object-cover" />
              </span>
            </span>
          )}
          {third && (
            <span className={`${frame} right-[5%] top-[30%] h-[60%] w-[30%] rotate-6 group-hover:rotate-3`}>
              <span className="relative block h-full w-full overflow-hidden rounded-brand">
                <SafeImage src={third.src} alt={third.alt} quality={90} sizes="(max-width: 1024px) 35vw, 18vw" className="object-cover" />
              </span>
            </span>
          )}
        </div>
      </Link>
    </section>
  );
}

const SERVICE_ICONS = { chat: MessageCircle, truck: Truck, sparkle: SparklesIcon };

/** Three looks for the service banners, in order: rose gradient, ivory ticket, deep plum. */
const SERVICE_TONES = [
  "bg-gradient-to-br from-brand-primary via-brand-rose to-brand-coral text-white",
  "bg-gradient-to-br from-brand-surface via-brand-muted to-brand-tint text-brand-ink ring-1 ring-brand-border",
  "bg-gradient-to-br from-brand-ink via-brand-950 to-brand-primary-hover text-white",
];

/**
 * Small banners for the store's services, drawn in code: the first wider
 * than the others. A WhatsApp banner shows only when the store has a
 * WhatsApp link.
 */
export function ServiceBanners({ banners, whatsapp }: { banners: NonNullable<Home["serviceBanners"]>; whatsapp?: string }) {
  const shown = banners.flatMap((banner) =>
    banner.href === "whatsapp" ? (whatsapp ? [{ ...banner, href: whatsapp }] : []) : [banner]
  );
  if (shown.length === 0) return null;
  return (
    <section className="grid gap-3 py-8 sm:gap-5 sm:py-12 lg:grid-cols-[1.35fr_1fr_1fr]" aria-label="Services">
      {shown.map((banner, index) => {
        const Icon = SERVICE_ICONS[banner.icon];
        const external = banner.href.startsWith("http");
        const dark = index !== 1;
        return (
          <Link
            key={banner.title}
            href={banner.href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className={`group relative isolate flex items-center gap-4 overflow-hidden rounded-brand-lg p-4 shadow-subtle sm:min-h-[176px] sm:flex-col sm:items-stretch sm:justify-between sm:gap-0 sm:p-6 transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none lg:p-7 ${
              SERVICE_TONES[index % SERVICE_TONES.length]
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute -right-10 -top-10 -z-10 h-40 w-40 rounded-full ${dark ? "bg-white/10" : "bg-brand-primary/10"}`}
            />
            <Icon
              aria-hidden="true"
              className={`absolute -bottom-6 right-4 -z-10 hidden h-32 w-32 -rotate-12 sm:block ${dark ? "text-white/10" : "text-brand-primary/10"}`}
            />
            {/* Phones: one compact row, icon, copy and an arrow. */}
            <span className="flex min-w-0 flex-1 items-center gap-4 sm:block">
              <span
                className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full ${
                  dark ? "bg-white/15 ring-1 ring-white/30" : "bg-brand-tint text-brand-primary ring-1 ring-brand-primary/15"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className={`block text-[10px] font-medium uppercase tracking-[0.22em] sm:mt-4 sm:text-xs ${dark ? "text-white/80" : "text-brand-primary"}`}>
                  {banner.eyebrow}
                </span>
                <span className={`mt-0.5 block text-lg font-semibold leading-tight sm:mt-1 sm:text-2xl ${dark ? "" : "text-brand-primary-hover"}`}>
                  {banner.title}
                </span>
                <span className={`mt-1 hidden text-sm sm:block ${dark ? "text-white/85" : "text-brand-muted-ink"}`}>{banner.subtitle}</span>
              </span>
            </span>
            <span
              aria-hidden="true"
              className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full sm:hidden ${dark ? "bg-white/20" : "bg-brand-tint text-brand-primary"}`}
            >
              <ArrowRight className="h-4 w-4" />
            </span>
            <span className={`mt-5 hidden items-center gap-1.5 text-sm font-semibold sm:inline-flex ${dark ? "" : "text-brand-primary"}`}>
              {banner.ctaText} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </span>
            <Sparkles
              className={dark ? "text-white/70" : "text-brand-coral"}
              points={[
                { left: "70%", top: "20%", size: 12 },
                { left: "86%", top: "46%", size: 8 },
              ]}
            />
            <Glare delay={index * 1.1} className={dark ? "via-white/30" : "via-white/30"} />
          </Link>
        );
      })}
    </section>
  );
}

const BENEFIT_ICONS = { truck: Truck, shield: ShieldCheck, lock: Lock, package: Package, chat: MessageCircle };

/** A row of the store's promises with icons, the free-delivery amount from the shipping settings. */
export function BenefitsBar({ items, threshold }: { items: NonNullable<Home["benefits"]>; threshold: number | null }) {
  const shown = items.flatMap((item) =>
    item.freeDelivery ? (threshold ? [{ ...item, subtitle: `On orders over ${wholePrice(threshold)}` }] : []) : [item]
  );
  if (shown.length === 0) return null;
  return (
    <section className="py-4 sm:py-6" aria-label="Our promises">
      {/* Wrapping flex rather than a grid, so an odd last item stretches across
          its row instead of leaving an empty cell. */}
      <ul className="flex flex-wrap gap-px overflow-hidden rounded-brand-lg bg-brand-border ring-1 ring-brand-border">
        {shown.map((item) => {
          const Icon = BENEFIT_ICONS[item.icon];
          return (
            <li
              key={item.title}
              className="flex flex-1 basis-[calc(50%-1px)] flex-col items-center gap-2 bg-brand-surface px-3 py-4 text-center sm:basis-[calc(33.333%-1px)] sm:flex-row sm:gap-3 sm:px-5 sm:py-5 sm:text-left lg:basis-0"
            >
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-primary ring-1 ring-brand-primary/15">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-brand-ink">{item.title}</span>
                <span className="block text-xs text-brand-muted-ink">{item.subtitle}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The newsletter as a banner: copy and the sign-up form on the clear left
 * of a lifestyle photograph; on phones the picture sits above the form.
 */
export function NewsletterBanner({ content }: { content: NonNullable<Home["newsletter"]> }) {
  const heading = (
    <>
      {content.eyebrow && <p className="text-[11px] font-medium uppercase tracking-[0.25em] text-brand-primary sm:text-xs">{content.eyebrow}</p>}
      <h2 className="mt-2 text-[24px] font-semibold leading-tight text-brand-primary-hover sm:text-4xl">{content.title}</h2>
    </>
  );
  return (
    <section className="py-4 sm:py-6" aria-label={content.title}>
      <div className="relative isolate grid overflow-hidden rounded-brand-lg bg-brand-tint ring-1 ring-brand-border lg:min-h-[360px] lg:items-center">
        <div className="relative aspect-[4/3] sm:aspect-[3/2] lg:absolute lg:inset-0 lg:aspect-auto">
          <SafeImage src={content.image} alt="" quality={90} sizes="100vw" className="object-cover object-right" />
          {/* Below desktop the heading sits on the clear left of the photograph. */}
          <div className="absolute inset-y-0 left-0 flex w-[58%] flex-col justify-center pl-5 pr-2 sm:pl-10 lg:hidden">
            <Sparkles className="text-brand-coral" points={[{ left: "70%", top: "18%", size: 14 }]} />
            {heading}
          </div>
        </div>
        <Sheen />
        <div className="relative z-10 px-6 py-6 text-center sm:px-12 sm:py-8 lg:max-w-[520px] lg:py-12 lg:text-left">
          <div className="hidden lg:block">
            <Sparkles className="text-brand-coral" points={[{ left: "86%", top: "10%", size: 14 }]} />
            {heading}
          </div>
          <p className="mb-5 text-[15px] leading-relaxed text-brand-muted-ink lg:mt-3">{content.subtitle}</p>
          <NewsletterSignup source="home-banner" tone="light" />
        </div>
      </div>
    </section>
  );
}

/**
 * "A scent for every occasion": four tall photographs of models wearing one
 * fragrance each, the occasion in a frosted chip on the picture and the
 * product's name and live price under it, linking to the product.
 */
export function OccasionTiles({ content, products }: { content: NonNullable<Home["occasions"]>; products: Map<string, Product> }) {
  return (
    <section className="py-4 sm:py-6" aria-labelledby="scent-occasions">
      <Heading id="scent-occasions" eyebrow={content.eyebrow} title={content.title} />
      <ul data-autoscroll className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {content.items.map((item) => {
          const product = products.get(item.product);
          const pricing = price(product);
          return (
            <li key={item.label} className="w-[72%] flex-shrink-0 snap-start sm:w-auto">
              <Link
                href={product ? `/products/${product.slug}` : "/categories/perfumes"}
                className="group flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
              >
                <span className="relative block aspect-[3/4] overflow-hidden">
                  <SafeImage
                    src={item.image}
                    alt={item.alt}
                    quality={90}
                    sizes="(max-width: 640px) 72vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-[center_25%] transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-brand-surface/85 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-brand-primary-hover shadow-subtle ring-1 ring-white/70 backdrop-blur">
                    {item.label}
                  </span>
                  {pricing?.hasDiscount && (
                    <span className="absolute right-3 top-3 rounded-full bg-brand-primary px-2.5 py-1 text-xs font-semibold text-white">
                      {pricing.discountPercent}% off
                    </span>
                  )}
                </span>
                <span className="flex flex-1 flex-col gap-1 p-4">
                  <span className="text-sm text-brand-muted-ink">{item.line}</span>
                  {product && <span className="text-base font-semibold leading-snug text-brand-ink">{product.name}</span>}
                  {pricing && (
                    <span className="mt-auto flex items-baseline gap-2 pt-1">
                      <span className="text-base font-semibold text-brand-primary">{formatPrice(pricing.price)}</span>
                      {pricing.hasDiscount && <span className="text-sm text-brand-muted-ink line-through">{formatPrice(pricing.compareAtPrice!)}</span>}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Three big round links (for her, for him, unisex) with each category's own
 * photograph, a rose ring and a label under it.
 */
export function AudienceCircles({
  content,
  items,
}: {
  content: NonNullable<Home["audienceCircles"]>;
  items: { label: string; href: string; image: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="audience-circles">
      <Heading id="audience-circles" eyebrow={content.eyebrow} title={content.title} />
      <ul className="mx-auto grid max-w-4xl grid-cols-3 gap-4 sm:gap-10">
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className="group flex flex-col items-center gap-3 text-center">
              <span className="relative block aspect-square w-full overflow-hidden rounded-full bg-white shadow-lift ring-4 ring-brand-tint transition-[transform,box-shadow] duration-300 group-hover:-translate-y-1.5 group-hover:ring-brand-primary motion-reduce:transform-none">
                <SafeImage src={item.image} alt="" quality={90} sizes="(max-width: 640px) 30vw, 260px" className="object-cover" />
              </span>
              <span className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-ink transition-colors group-hover:text-brand-primary sm:text-base">
                {item.label}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * "Shop by skin concern": a photograph per concern of someone caring for it
 * with a real product, the concern's live product count and its featured
 * product's price, each card linking to the catalog filtered to that concern.
 * The pictures show the routine, never a before-and-after result.
 */
export function ConcernTiles({
  content,
  products,
  counts,
}: {
  content: NonNullable<Home["concerns"]>;
  products: Map<string, Product>;
  counts: Record<string, number>;
}) {
  const items = content.items.filter((item) => (counts[item.concern] ?? 0) > 0);
  if (items.length === 0) return null;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="skin-concerns">
      <Heading id="skin-concerns" eyebrow={content.eyebrow} title={content.title} />
      <ul data-autoscroll className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {items.map((item) => {
          const product = products.get(item.product);
          const pricing = price(product);
          return (
            <li key={item.concern} className="w-[64%] flex-shrink-0 snap-start sm:w-auto">
              <Link
                href={`/products?concern=${encodeURIComponent(item.concern)}`}
                className="group flex h-full flex-col overflow-hidden rounded-brand-lg bg-white shadow-subtle ring-1 ring-brand-border transition-[box-shadow,transform] duration-300 hover:-translate-y-1 hover:shadow-lift motion-reduce:transform-none"
              >
                <span className="relative block aspect-[4/5] overflow-hidden">
                  <SafeImage
                    src={item.image}
                    alt={item.alt}
                    quality={90}
                    sizes="(max-width: 640px) 64vw, (max-width: 1024px) 33vw, 20vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <span className="absolute bottom-3 left-3 rounded-full bg-brand-surface/85 px-3 py-1 text-xs font-semibold text-brand-primary-hover shadow-subtle ring-1 ring-white/70 backdrop-blur">
                    {counts[item.concern]} products
                  </span>
                </span>
                <span className="flex flex-1 flex-col gap-1 p-4">
                  <span className="text-base font-semibold leading-snug text-brand-ink">{item.label}</span>
                  <span className="text-sm leading-snug text-brand-muted-ink">{item.tip}</span>
                  {product && (
                    <span className="mt-auto pt-2 text-xs text-brand-muted-ink">
                      Try <span className="font-medium text-brand-ink">{product.name}</span>
                      {pricing && <span className="ml-1.5 text-sm font-semibold text-brand-primary">{formatPrice(pricing.price)}</span>}
                    </span>
                  )}
                  <span className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-brand-primary">
                    Shop the edit <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
