import React from "react";
import Image from "next/image";
import { defaultHomeDesign, frameStyle, type HomeDesign } from "@/theme/home-design";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { ChatIcon, CottonIcon, IconBadge, PrintIcon, SetIcon, SizeIcon, TwinkleIcon } from "./PremiumIcons";
import { kidsHome, type Candy } from "@/theme/kids.content";
import { JsonLd } from "@/components/seo/JsonLd";
import { faqJsonLd } from "@/lib/seo/structured-data";
import { CherryMark, candyBg } from "./Doodles";

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                */
/* -------------------------------------------------------------------------- */

function SectionHead({
  eyebrow,
  title,
  subtitle,
  align = "left",
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  action?: React.ReactNode;
}) {
  return (
    <div
      className={`mb-6 flex flex-col gap-3 sm:mb-8 ${
        align === "center" ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"
      }`}
    >
      <div className={align === "center" ? "max-w-2xl" : "max-w-2xl"}>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="section-title mt-2">{title}</h2>
        {subtitle && <p className="mt-2 text-[15px] text-brand-muted-ink">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
/* -------------------------------------------------------------------------- */
/* Promise ticker                                                             */
/* -------------------------------------------------------------------------- */

export function PromiseTicker({ lines = kidsHome.ticker }: { lines?: string[] }) {
  const ticker = lines.filter(Boolean);
  if (ticker.length === 0) return null;
  const items = [...ticker, ...ticker];
  return (
    <div className="relative mt-4 overflow-hidden rounded-full bg-brand-ink py-3 text-white sm:mt-5" aria-label="Our promises">
      <ul className="flex w-max animate-marquee gap-10 whitespace-nowrap pl-10 text-sm font-bold">
        {items.map((line, i) => (
          <li key={`${line}-${i}`} className="flex items-center gap-10" aria-hidden={i >= ticker.length}>
            {line}
            <TwinkleIcon className="h-2.5 w-2.5 text-brand-primary" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shop by style                                                              */
/* -------------------------------------------------------------------------- */

export function StyleTiles({
  counts,
  tiles = defaultHomeDesign().categories,
}: {
  counts: Record<string, number>;
  tiles?: HomeDesign["categories"];
}) {
  const { categories } = kidsHome;
  const candyFor = (slug: string, i: number) =>
    categories.items.find((item) => item.slug === slug)?.candy ?? categories.items[i % categories.items.length].candy;
  const items = tiles
    .map((tile, i) => ({ ...tile, candy: candyFor(tile.slug, i) }))
    .filter((item) => (counts[item.slug] ?? 0) > 0);
  if (items.length === 0) return null;
  return (
    <section className="py-10 sm:py-14" aria-labelledby="shop-by-style">
      <SectionHead eyebrow={categories.eyebrow} title={categories.title} />
      <ul id="shop-by-style" className="edge-scroller flex snap-x gap-3 sm:gap-4 lg:grid lg:grid-cols-5">
        {items.map((item, i) => (
          <li key={item.slug} className="w-[62%] flex-shrink-0 snap-start sm:w-[38%] lg:w-auto">
            <Link
              href={`/categories/${item.slug}`}
              className={`group relative flex h-full flex-col overflow-hidden rounded-brand-xl ${candyBg[item.candy]} p-3 transition-transform duration-300 hover:-translate-y-1`}
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-[20px] bg-white">
                <Image
                  src={item.image.src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 18vw, 60vw"
                  className="object-cover"
                  style={frameStyle(item.image)}
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-brand-ink">
                  {counts[item.slug]} styles
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-3">
                <div>
                  <h3 className="font-heading text-xl font-semibold leading-tight">{item.label}</h3>
                  <p className="text-[13px] text-brand-muted-ink">{item.note}</p>
                </div>
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white text-brand-ink transition-colors group-hover:bg-brand-primary group-hover:text-white">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Shop by age                                                                */
/* -------------------------------------------------------------------------- */

export function AgePicker({ counts }: { counts: Record<string, number> }) {
  const { ages } = kidsHome;
  return (
    <section
      id="age"
      className="relative isolate scroll-mt-28 overflow-hidden rounded-brand-xl bg-white px-5 py-8 ring-1 ring-brand-border sm:px-10 sm:py-10"
      aria-labelledby="shop-by-age"
    >
      <div className="grid items-center gap-6 lg:grid-cols-[0.9fr_1.6fr]">
        <div>
          <p className="eyebrow">{ages.eyebrow}</p>
          <h2 id="shop-by-age" className="section-title mt-2">
            {ages.title}
          </h2>
          <p className="mt-2 text-[15px] text-brand-muted-ink">{ages.subtitle}</p>
          <Link href="/size-guide" className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-brand-primary hover:underline">
            <SizeIcon className="h-5 w-5" /> Open the size guide
          </Link>
        </div>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {ages.sizes.map((size) => (
            <li key={size.value}>
              <Link
                href={`/products?size=${encodeURIComponent(size.value)}`}
                className={`group flex aspect-square flex-col items-center justify-center rounded-full ${candyBg[size.candy]} text-center ring-2 ring-transparent transition-all hover:-translate-y-1 hover:ring-brand-ink`}
              >
                <span className="font-heading text-3xl font-semibold leading-none sm:text-[34px]">{size.label}</span>
                <span className="mt-1 text-[11px] font-extrabold uppercase tracking-wider text-brand-muted-ink">years</span>
                {counts[size.value] !== undefined && (
                  <span className="sr-only">{counts[size.value]} styles in stock</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Girls / boys                                                               */
/* -------------------------------------------------------------------------- */

export function AudienceSplit({ cards = defaultHomeDesign().split }: { cards?: HomeDesign["split"] }) {
  return (
    <section className="grid gap-4 py-10 sm:grid-cols-2 sm:gap-5 sm:py-14" aria-label="Shop girls and boys">
      {cards.map((card, i) => ({ ...card, candy: kidsHome.split[i % kidsHome.split.length].candy })).map((card) => (
        <Link
          key={card.href + card.title}
          href={card.href}
          className={`group relative isolate flex min-h-[340px] overflow-hidden rounded-brand-xl ${candyBg[card.candy]} sm:min-h-[420px]`}
        >
          <div className="relative z-10 flex max-w-[55%] flex-col justify-end p-6 sm:p-8">
            <p className="eyebrow">{card.eyebrow}</p>
            <h2 className="mt-2 font-heading text-3xl font-semibold leading-[1.05] sm:text-[40px]">{card.title}</h2>
            <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-brand-ink px-5 py-3 text-sm font-extrabold text-white transition-colors group-hover:bg-brand-primary">
              {card.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </div>
          <div className="absolute inset-y-0 right-0 w-[55%]">
            <div className="absolute bottom-0 right-4 top-6 overflow-hidden rounded-t-[999px] bg-white ring-8 ring-white/60 sm:right-8 sm:top-8 lg:left-4">
              <Image
                src={card.image.src}
                alt={card.alt}
                fill
                sizes="(min-width: 640px) 25vw, 55vw"
                className="object-cover"
                style={frameStyle(card.image)}
              />
            </div>
          </div>
        </Link>
      ))}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Editorial banner                                                           */
/* -------------------------------------------------------------------------- */

/**
 * A full-bleed editorial banner. The photographs keep their empty side (left
 * on desktop, top on phones) free for the copy, so the text never sits on the
 * clothes.
 */
export function EditorialBanner({ banner = defaultHomeDesign().banner }: { banner?: HomeDesign["banner"] }) {
  if (!banner.enabled) return null;
  return (
    <section className="py-6 sm:py-10" aria-label={banner.title}>
      <Link
        href={banner.href}
        className="group relative isolate block overflow-hidden rounded-brand-xl bg-brand-ivory"
      >
        {/* Two framed pictures rather than <picture>, because each breakpoint
            keeps its own focus and zoom from the designer. */}
        <div className="relative aspect-[2/3] overflow-hidden md:hidden">
          <Image src={banner.mobile.src} alt={banner.alt} fill sizes="100vw" className="object-cover" style={frameStyle(banner.mobile)} />
        </div>
        <div className="relative hidden overflow-hidden md:block md:aspect-[16/9] xl:aspect-[2/1]">
          <Image src={banner.desktop.src} alt={banner.alt} fill sizes="(min-width: 1440px) 1400px, 100vw" className="object-cover" style={frameStyle(banner.desktop)} />
        </div>
        <div className="absolute inset-x-0 top-0 p-6 sm:p-10 md:inset-y-0 md:flex md:w-[46%] md:flex-col md:justify-center md:p-12 lg:p-16">
          <p className="eyebrow">{banner.eyebrow}</p>
          <h2 className="mt-2 font-heading text-[34px] font-semibold leading-[1.02] text-brand-ink sm:text-5xl lg:text-6xl">
            {banner.title}
          </h2>
          <p className="mt-3 hidden max-w-sm text-base leading-relaxed text-brand-muted-ink sm:block">{banner.body}</p>
          <span className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-brand-ink px-6 py-3.5 sm:mt-6 text-sm font-extrabold text-white transition-colors group-hover:bg-brand-primary">
            {banner.ctaLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Fabric story                                                               */
/* -------------------------------------------------------------------------- */

const FABRIC_ICONS = [CottonIcon, PrintIcon, SetIcon, SizeIcon];

export function FabricStory({ image = defaultHomeDesign().fabricImage }: { image?: HomeDesign["fabricImage"] }) {
  const { fabric } = kidsHome;
  return (
    <section className="py-10 sm:py-14" aria-labelledby="fabric-story">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className="relative order-last lg:order-first">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[40px] bg-white sm:aspect-[5/5]">
            <Image src={image.src} alt={fabric.image.alt} fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" style={frameStyle(image)} />
          </div>
          <div className="absolute -bottom-5 left-5 rotate-[-4deg] rounded-brand-lg bg-white px-5 py-3 shadow-lift ring-1 ring-brand-border sm:left-8">
            <p className="font-heading text-2xl font-semibold text-brand-primary">100% cotton</p>
            <p className="text-xs font-bold text-brand-muted-ink">Breathable, soft, easy to wash</p>
          </div>
        </div>
        <div>
          <p className="eyebrow">{fabric.eyebrow}</p>
          <h2 id="fabric-story" className="section-title mt-2">
            {fabric.title}
          </h2>
          <p className="mt-4 text-base leading-relaxed text-brand-muted-ink sm:text-lg">{fabric.body}</p>
          <ul className="mt-7 grid gap-3 sm:grid-cols-2">
            {fabric.points.map((point, i) => {
              const Icon = FABRIC_ICONS[i % FABRIC_ICONS.length];
              return (
                <li key={point.title} className="group flex items-center gap-4 rounded-brand-lg bg-white p-4 ring-1 ring-brand-border transition-shadow hover:shadow-lift">
                  <IconBadge>
                    <Icon />
                  </IconBadge>
                  <span>
                    <span className="block font-extrabold text-brand-ink">{point.title}</span>
                    <span className="block text-sm text-brand-muted-ink">{point.text}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Philosophy                                                                 */
/* -------------------------------------------------------------------------- */

export function StoryBand({ image = defaultHomeDesign().storyImage }: { image?: HomeDesign["storyImage"] }) {
  const { story } = kidsHome;
  return (
    <section className="relative isolate overflow-hidden rounded-brand-xl bg-brand-ink text-white" aria-labelledby="our-philosophy">
      <span aria-hidden="true" className="absolute -right-20 -top-24 -z-10 h-80 w-80 rounded-full bg-brand-primary/30 blur-3xl" />
      <div className="grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:p-14">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-coral">{story.eyebrow}</p>
          <h2 id="our-philosophy" className="mt-3 font-heading text-3xl font-semibold leading-[1.1] text-white sm:text-[44px]">
            {story.title}
          </h2>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">{story.body}</p>
          <Link href={story.cta.href} className="btn-pill-light mt-7 gap-2 px-6 py-3.5 font-extrabold">
            {story.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] rounded-b-[40px] bg-white">
            <Image src={image.src} alt={story.image.alt} fill sizes="(min-width: 1024px) 30vw, 80vw" className="object-cover" style={frameStyle(image)} />
          </div>
          <div className="absolute -left-4 bottom-8 flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-lift">
            <CherryMark className="h-14 w-14" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* FAQ (with FAQPage markup for answer engines)                               */
/* -------------------------------------------------------------------------- */

export function KidsFaq() {
  const { faq } = kidsHome;
  return (
    <section className="py-10 sm:py-14" aria-labelledby="faq-title">
      <JsonLd data={faqJsonLd(faq.items.map((item) => ({ question: item.q, answer: item.a })))} />
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.4fr]">
        <div>
          <p className="eyebrow">{faq.eyebrow}</p>
          <h2 id="faq-title" className="section-title mt-2">
            {faq.title}
          </h2>
          <p className="mt-3 text-[15px] text-brand-muted-ink">
            Can&apos;t find your answer? <Link href="/contact" className="font-extrabold text-brand-primary hover:underline">Get in touch</Link>.
          </p>
        </div>
        <div className="divide-y divide-brand-border rounded-brand-xl bg-white px-5 ring-1 ring-brand-border sm:px-7">
          {faq.items.map((item, i) => (
            <details key={item.q} className="group py-5" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[17px] font-extrabold text-brand-ink">
                {item.q}
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-primary transition-transform group-open:rotate-45">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </span>
              </summary>
              <p className="mt-3 pr-10 text-[15px] leading-relaxed text-brand-muted-ink">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* WhatsApp sizing help                                                       */
/* -------------------------------------------------------------------------- */

export function SizingHelp({ whatsappHref }: { whatsappHref?: string }) {
  if (!whatsappHref) return null;
  const { help } = kidsHome;
  return (
    <section className="relative isolate mb-6 overflow-hidden rounded-brand-xl bg-candy-mint px-6 py-8 sm:px-10" aria-label={help.title}>
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <IconBadge size="lg">
            <ChatIcon />
          </IconBadge>
          <div>
            <h2 className="font-heading text-2xl font-semibold sm:text-3xl">{help.title}</h2>
            <p className="mt-1 text-[15px] text-brand-muted-ink">{help.body}</p>
          </div>
        </div>
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-action flex-shrink-0 bg-brand-leaf-deep px-6 py-4 font-extrabold text-white hover:bg-brand-ink"
        >
          <ChatIcon className="h-5 w-5" /> {help.cta}
        </a>
      </div>
    </section>
  );
}
