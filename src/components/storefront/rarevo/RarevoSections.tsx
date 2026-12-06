import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Armchair, CalendarCheck, Crown, Gem, MessageCircle, Plus, Sparkle } from "lucide-react";
import { defaultHomeDesign, frameStyle, type HomeDesign } from "@/theme/home-design";
import { rarevoHome, type Tint } from "@/theme/rarevo.content";
import { JsonLd } from "@/components/seo/JsonLd";
import { WhatsAppIcon } from "@/components/storefront/WhatsAppIcon";
import { getStoreContact, whatsappHref } from "@/lib/seo/site";
import { faqJsonLd } from "@/lib/seo/structured-data";

/* -------------------------------------------------------------------------- */
/* Shared bits                                                                */
/* -------------------------------------------------------------------------- */

export const tintBg: Record<Tint, string> = {
  blush: "bg-candy-blush",
  peach: "bg-candy-peach",
  butter: "bg-candy-butter",
  mint: "bg-candy-mint",
  sky: "bg-candy-sky",
  lilac: "bg-candy-lilac",
};

/** The logo's four-pointed star, as a small ornament. */
export function StarMark({ className = "h-3 w-3" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`fill-current ${className}`} aria-hidden="true">
      <path d="M12 0C12.6 6.6 17.4 11.4 24 12C17.4 12.6 12.6 17.4 12 24C11.4 17.4 6.6 12.6 0 12C6.6 11.4 11.4 6.6 12 0Z" />
    </svg>
  );
}

export function SectionHead({
  eyebrow,
  title,
  subtitle,
  align = "left",
  action,
  id,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  action?: React.ReactNode;
  id?: string;
}) {
  return (
    <div
      className={`mb-7 flex flex-col gap-3 sm:mb-10 ${
        align === "center" ? "items-center text-center" : "sm:flex-row sm:items-end sm:justify-between"
      }`}
    >
      <div className="max-w-2xl">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 id={id} className="section-title mt-3">
          {title}
        </h2>
        {subtitle && <p className="mt-3 text-[15px] leading-relaxed text-brand-muted-ink">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Promise strip                                                              */
/* -------------------------------------------------------------------------- */

export function PromiseStrip({ lines = rarevoHome.ticker }: { lines?: string[] }) {
  const items = lines.filter(Boolean);
  if (items.length === 0) return null;
  const loop = [...items, ...items];
  return (
    <div className="relative mt-4 overflow-hidden border-y border-brand-border py-3.5 sm:mt-6" aria-label="The Rarevo promise">
      <ul className="flex w-max animate-marquee gap-10 whitespace-nowrap pl-10 text-[13px] font-medium uppercase tracking-[0.18em] text-brand-muted-ink">
        {loop.map((line, i) => (
          <li key={`${line}-${i}`} className="flex items-center gap-10" aria-hidden={i >= items.length}>
            {line}
            <StarMark className="h-2.5 w-2.5 text-brand-accent" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Shop by room                                                               */
/* -------------------------------------------------------------------------- */

export function RoomTiles({
  counts,
  tiles = defaultHomeDesign().categories,
}: {
  counts: Record<string, number>;
  tiles?: HomeDesign["categories"];
}) {
  const { rooms } = rarevoHome;
  const tintFor = (slug: string, i: number) =>
    rooms.items.find((item) => item.slug === slug)?.tint ?? rooms.items[i % rooms.items.length].tint;
  const items = tiles.map((tile, i) => ({ ...tile, tint: tintFor(tile.slug, i) })).filter((item) => (counts[item.slug] ?? 0) > 0);
  if (items.length === 0) return null;
  return (
    <section className="py-14 sm:py-20" aria-labelledby="shop-by-room">
      <SectionHead
        id="shop-by-room"
        eyebrow={rooms.eyebrow}
        title={rooms.title}
        action={
          <Link href="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-primary hover:underline">
            View every piece <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        }
      />
      <ul className="edge-scroller flex snap-x gap-3 sm:gap-4 lg:grid lg:grid-cols-5">
        {items.map((item) => (
          <li key={item.slug} className="w-[64%] flex-shrink-0 snap-start sm:w-[40%] lg:w-auto">
            <Link href={`/categories/${item.slug}`} className="group block">
              <div className={`relative aspect-[4/5] overflow-hidden rounded-t-[999px] ${tintBg[item.tint]}`}>
                <Image
                  src={item.image.src}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 18vw, 62vw"
                  className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  style={frameStyle(item.image)}
                />
              </div>
              <div className="flex items-start justify-between gap-2 pt-4">
                <div>
                  <h3 className="font-heading text-2xl font-medium leading-tight text-brand-ink">{item.label}</h3>
                  <p className="mt-0.5 text-[13px] text-brand-muted-ink">
                    {item.note} · {counts[item.slug]} {counts[item.slug] === 1 ? "piece" : "pieces"}
                  </p>
                </div>
                <span className="mt-1 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border border-brand-border-strong text-brand-ink transition-colors group-hover:border-brand-primary group-hover:bg-brand-primary group-hover:text-white">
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
/* Showroom visit / members' collection                                       */
/* -------------------------------------------------------------------------- */

const SPLIT_ICONS = [CalendarCheck, Crown];

export function VipSplit({ cards = defaultHomeDesign().split }: { cards?: HomeDesign["split"] }) {
  return (
    <section className="grid gap-4 py-10 sm:grid-cols-2 sm:gap-5 sm:py-14" aria-label="Rarevo VIP">
      {cards.map((card, i) => {
        const Icon = SPLIT_ICONS[i % SPLIT_ICONS.length];
        const tint = rarevoHome.split[i % rarevoHome.split.length].tint;
        return (
          <Link
            key={card.href + card.title}
            href={card.href}
            className={`group relative isolate flex min-h-[300px] overflow-hidden rounded-brand-xl ${tintBg[tint]} sm:min-h-[440px]`}
          >
            <div className="relative z-10 flex w-full flex-col justify-end p-6 min-[480px]:max-w-[56%] sm:p-9">
              <span className="mb-auto flex h-11 w-11 items-center justify-center rounded-full bg-white/80 text-brand-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="eyebrow mt-8">{card.eyebrow}</p>
              <h2 className="mt-2 font-heading text-[32px] font-medium leading-[1.02] text-brand-ink sm:text-[44px]">{card.title}</h2>
              <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-brand-secondary px-5 py-3 text-sm font-medium text-white transition-colors group-hover:bg-brand-primary">
                {card.cta} <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            {/* On narrow phones the copy takes the whole card; the arch returns from 480px. */}
            <div className="absolute inset-y-0 right-0 hidden w-[46%] min-[480px]:block">
              <div className="absolute bottom-0 left-0 right-4 top-6 overflow-hidden rounded-t-[999px] bg-white sm:right-8 sm:top-8">
                <Image
                  src={card.image.src}
                  alt={card.alt}
                  fill
                  sizes="(min-width: 640px) 25vw, 52vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                  style={frameStyle(card.image)}
                />
              </div>
            </div>
          </Link>
        );
      })}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Editorial banner                                                           */
/* -------------------------------------------------------------------------- */

export function EditorialBanner({ banner = defaultHomeDesign().banner }: { banner?: HomeDesign["banner"] }) {
  if (!banner.enabled) return null;
  return (
    <section className="py-8 sm:py-12" aria-label={banner.title}>
      <Link href={banner.href} className="group relative isolate block overflow-hidden rounded-brand-xl bg-brand-muted">
        <div className="relative aspect-[2/3] overflow-hidden md:hidden">
          <Image src={banner.mobile.src} alt={banner.alt} fill sizes="100vw" className="object-cover" style={frameStyle(banner.mobile)} />
        </div>
        <div className="relative hidden overflow-hidden md:block md:aspect-[16/9] xl:aspect-[2/1]">
          <Image
            src={banner.desktop.src}
            alt={banner.alt}
            fill
            sizes="(min-width: 1440px) 1400px, 100vw"
            className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.02]"
            style={frameStyle(banner.desktop)}
          />
        </div>
        <div className="absolute inset-x-0 top-0 p-7 sm:p-10 md:inset-y-0 md:flex md:w-[46%] md:flex-col md:justify-center md:p-14 lg:p-20">
          <p className="eyebrow">{banner.eyebrow}</p>
          <h2 className="mt-3 font-heading text-[38px] font-medium leading-[1] text-brand-ink sm:text-5xl lg:text-[64px]">
            {banner.title}
          </h2>
          <p className="mt-4 hidden max-w-sm text-base leading-relaxed text-brand-muted-ink sm:block">{banner.body}</p>
          <span className="btn-pill-dark mt-6 w-fit gap-2 px-6 py-3.5 transition-colors group-hover:bg-brand-primary">
            {banner.ctaLabel} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Craft                                                                      */
/* -------------------------------------------------------------------------- */

const CRAFT_ICONS = [Armchair, Gem, MessageCircle, Sparkle];

export function CraftStory({ image = defaultHomeDesign().fabricImage }: { image?: HomeDesign["fabricImage"] }) {
  const { craft } = rarevoHome;
  const { whatsapp } = getStoreContact();
  return (
    <section className="py-12 sm:py-20" aria-labelledby="craft-story">
      <div className="relative isolate overflow-hidden rounded-brand-xl bg-candy-mint px-5 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/brand/rarevo-mark.svg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-10 -z-10 w-[360px] opacity-[0.07] sm:w-[460px]"
        />
        <div className="grid items-center gap-12 lg:grid-cols-[0.95fr_1.15fr] lg:gap-16">
          {/* Pictures: the frame in an arch, a close-up of the detail, and
              the promise that every piece can be seen in person. */}
          <div className="relative order-last mx-auto w-full max-w-[460px] pb-10 pl-6 sm:pl-10 lg:order-first lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-brand-xl bg-brand-muted shadow-lift ring-[6px] ring-white/80">
              <Image src={image.src} alt={craft.image.alt} fill sizes="(min-width: 1024px) 38vw, 90vw" className="object-cover" style={frameStyle(image)} />
            </div>
            <div className="absolute bottom-0 left-0 w-[44%] overflow-hidden rounded-brand-xl bg-brand-muted shadow-lift ring-[5px] ring-white">
              <div className="relative aspect-square">
                <Image
                  src="/brand/home/craft-detail.webp"
                  alt="Walnut frame and cane panel of the RR851 armchair"
                  fill
                  sizes="(min-width: 1024px) 18vw, 40vw"
                  className="object-cover"
                />
              </div>
            </div>
            <div className="absolute right-3 top-8 flex items-center gap-2.5 rounded-full bg-white/95 py-2 pl-2 pr-4 shadow-lift ring-1 ring-brand-border backdrop-blur sm:right-6">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary text-white">
                <Gem className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="leading-tight">
                <span className="block text-[13px] font-semibold text-brand-ink">Premium furniture</span>
                <span className="block text-[11px] text-brand-muted-ink">From Palakkad</span>
              </span>
            </div>
          </div>

          <div>
            <p className="eyebrow">{craft.eyebrow}</p>
            <h2 id="craft-story" className="section-title mt-3 max-w-lg">
              {craft.title}
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-brand-muted-ink sm:text-base">{craft.body}</p>
            <ol className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
              {craft.points.map((point, i) => {
                const Icon = CRAFT_ICONS[i % CRAFT_ICONS.length];
                return (
                  <li
                    key={point.title}
                    className="group relative rounded-brand-lg bg-white p-4 ring-1 ring-brand-border/70 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
                  >
                    <div className="flex items-start justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-tint text-brand-primary transition-colors group-hover:bg-brand-primary group-hover:text-white sm:h-11 sm:w-11">
                        <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5" aria-hidden="true" />
                      </span>
                      <span className="font-heading text-xl text-brand-300 sm:text-2xl" aria-hidden="true">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3 className="mt-4 font-heading text-[17px] font-medium leading-snug text-brand-ink sm:text-lg">{point.title}</h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-brand-muted-ink sm:text-sm">{point.text}</p>
                  </li>
                );
              })}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              {whatsapp && (
                <a
                  href={whatsappHref(whatsapp, "Hi Rarevo, I'd like to know more about your furniture.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-pill-dark gap-2 px-6 py-3.5"
                >
                  <WhatsAppIcon className="h-4 w-4" /> Chat on WhatsApp
                </a>
              )}
              <Link href="/products" className="btn-pill-light gap-2 px-6 py-3.5 ring-1 ring-brand-border">
                Explore the collection <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Our story                                                                  */
/* -------------------------------------------------------------------------- */

export function StoryBand({ image = defaultHomeDesign().storyImage }: { image?: HomeDesign["storyImage"] }) {
  const { story } = rarevoHome;
  return (
    <section className="relative isolate overflow-hidden rounded-brand-xl bg-brand-500 text-white" aria-labelledby="our-story">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/rarevo-mark-on-dark.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-6 -z-10 w-[420px] opacity-[0.06]"
      />
      <div className="grid items-center gap-10 p-7 sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:p-16">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-brand-coral">{story.eyebrow}</p>
          <h2 id="our-story" className="mt-4 font-heading text-[34px] font-medium leading-[1.05] text-white sm:text-[52px]">
            {story.title}
          </h2>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">{story.body}</p>
          <Link href={story.cta.href} className="btn-pill-light mt-8 gap-2 px-6 py-3.5">
            {story.cta.label} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="relative mx-auto w-full max-w-sm">
          <div className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] bg-brand-muted">
            <Image src={image.src} alt={story.image.alt} fill sizes="(min-width: 1024px) 30vw, 80vw" className="object-cover" style={frameStyle(image)} />
          </div>
          <span className="absolute -left-3 bottom-10 flex h-16 w-16 items-center justify-center rounded-full bg-brand-ivory text-brand-primary shadow-lift">
            <StarMark className="h-6 w-6" />
          </span>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Members' lounge band                                                        */
/* -------------------------------------------------------------------------- */

export function MembersBand() {
  return (
    <section className="py-14 sm:py-20" aria-labelledby="members-band">
      <div className="grid gap-8 rounded-brand-xl border border-brand-border bg-white p-7 sm:p-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <p className="eyebrow inline-flex items-center gap-2">
            <Crown className="h-4 w-4" aria-hidden="true" /> Rarevo VIP
          </p>
          <h2 id="members-band" className="section-title mt-3">
            A members&apos; lounge for our closest clients
          </h2>
          <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-brand-muted-ink">
            VIP members can buy pieces from the members&apos; collection and get priority for private showroom visits.
            Request membership and our team will be in touch.
          </p>
        </div>
        <ul className="grid gap-3">
          {[
            { icon: Crown, title: "The members' collection", text: "Rare pieces reserved for members." },
            { icon: CalendarCheck, title: "Private visits, first", text: "Priority when you book the showroom." },
            { icon: Sparkle, title: "Personal attention", text: "One team who knows your home and your taste." },
          ].map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center gap-4 rounded-brand-lg bg-brand-ivory p-4">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white text-brand-primary ring-1 ring-brand-border">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-medium text-brand-ink">{title}</span>
                <span className="block text-sm text-brand-muted-ink">{text}</span>
              </span>
            </li>
          ))}
          <li className="flex flex-wrap gap-2 pt-2">
            <Link href="/members" className="btn-action-primary">
              Enter the members&apos; lounge
            </Link>
            <Link href="/visit" className="btn-action-secondary">
              Book a private visit
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* FAQ (with FAQPage markup for answer engines)                               */
/* -------------------------------------------------------------------------- */

export function RarevoFaq() {
  const { faq } = rarevoHome;
  return (
    <section className="py-14 sm:py-20" aria-labelledby="faq-title">
      <JsonLd data={faqJsonLd(faq.items.map((item) => ({ question: item.q, answer: item.a })))} />
      <div className="grid gap-8 lg:grid-cols-[0.8fr_1.4fr] lg:gap-16">
        <div>
          <p className="eyebrow">{faq.eyebrow}</p>
          <h2 id="faq-title" className="section-title mt-3">
            {faq.title}
          </h2>
          <p className="mt-4 text-[15px] text-brand-muted-ink">
            Something else on your mind?{" "}
            <Link href="/contact" className="font-medium text-brand-primary underline-offset-4 hover:underline">
              Get in touch
            </Link>
            .
          </p>
        </div>
        <div className="divide-y divide-brand-border border-y border-brand-border">
          {faq.items.map((item, i) => (
            <details key={item.q} className="group py-5" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-heading text-[21px] font-medium text-brand-ink sm:text-2xl">
                {item.q}
                <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-brand-border-strong text-brand-primary transition-transform group-open:rotate-45">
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
/* WhatsApp concierge                                                         */
/* -------------------------------------------------------------------------- */

export function ConciergeHelp({ whatsappHref }: { whatsappHref?: string }) {
  if (!whatsappHref) return null;
  const { help } = rarevoHome;
  return (
    <section className="mb-8 overflow-hidden rounded-brand-xl bg-candy-mint px-6 py-8 sm:px-10" aria-label={help.title}>
      <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-white text-brand-primary">
            <MessageCircle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-heading text-[26px] font-medium leading-tight sm:text-3xl">{help.title}</h2>
            <p className="mt-1 text-[15px] text-brand-muted-ink">{help.body}</p>
          </div>
        </div>
        <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-action-primary flex-shrink-0 px-6 py-4">
          <MessageCircle className="h-5 w-5" aria-hidden="true" /> {help.cta}
        </a>
      </div>
    </section>
  );
}
