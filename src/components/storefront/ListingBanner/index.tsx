import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles as SparklesIcon, Trophy } from "lucide-react";
import type { ListingBanner as Banner } from "@/theme/theme.config";
import { catalogQueryString, type CatalogQuery } from "@/lib/catalog/filters";
import { BrandMark } from "../BrandMark";
import { Sparkles } from "../sections/Sparkles";

/**
 * The first configured entry whose `match` fits the listing. `categoryTrail`
 * is the category's own slug then its parents', so a subcategory without an
 * entry of its own inherits its department's.
 */
export function pickListingBanner<T extends { match: Banner["match"] }>(
  entries: T[] | undefined,
  { categoryTrail = [], query }: { categoryTrail?: string[]; query: CatalogQuery }
): T | undefined {
  if (!entries || entries.length === 0) return undefined;
  for (const slug of categoryTrail) {
    const hit = entries.find((entry) => entry.match.category === slug);
    if (hit) return hit;
  }
  const [brand] = query.brands;
  const [family] = query.families;
  const [price] = query.prices;
  return (
    (brand && entries.find((entry) => entry.match.brand === brand)) ||
    (family && entries.find((entry) => entry.match.family === family)) ||
    (price && entries.find((entry) => entry.match.price === price)) ||
    (query.sort && entries.find((entry) => entry.match.sort === query.sort)) ||
    entries.find((entry) => Object.keys(entry.match).length === 0)
  );
}

/**
 * The banner for a one-brand or one-family listing, built from the filter
 * itself, so every brand and family a shopper clicks into gets its own
 * header without an entry per brand in the theme. Undefined otherwise.
 */
export function filterLanding(query: CatalogQuery, logos: Record<string, string> = {}) {
  const sameBrand = query.brands.length === 1 && query.families.length === 0;
  const sameFamily = query.families.length === 1 && query.brands.length === 0;
  if (!sameBrand && !sameFamily) return undefined;
  const value = sameBrand ? query.brands[0] : query.families[0];
  const banner: Banner = sameBrand
    ? { match: { brand: value }, eyebrow: "Shop the house", title: value }
    : { match: { family: value }, eyebrow: "Fragrance family", title: `${value} perfumes` };
  return { banner, scope: value, logo: sameBrand ? { name: value, src: logos[value] } : undefined };
}

/** Colourways for the drawn banner; `dark` ones take light type. */
const TONES = [
  { bg: "from-brand-600 via-brand-500 to-brand-400", dark: true },
  { bg: "from-brand-primary-hover via-brand-primary to-brand-coral", dark: true },
  { bg: "from-brand-50 via-brand-tint to-brand-100", dark: false },
  { bg: "from-brand-600 via-brand-500 to-brand-300", dark: true },
  { bg: "from-brand-ivory via-brand-tint to-brand-100", dark: false },
] as const;
const MOTIFS = ["arches", "rings", "waves", "rays", "dots"] as const;
type Motif = (typeof MOTIFS)[number];

/** A stable number from a string, so each listing always gets the same look. */
function hash(text: string) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/**
 * A listing's campaign header, drawn entirely in code: a compact wide banner
 * with the listing's title and live product count. On a brand's page the
 * brand's logo sits large on a white card; elsewhere the listing's key word
 * is set huge in outline across the right side. Colourway and pattern follow
 * from the listing, so each landing page looks like its own place.
 *
 * Two cards under it re-sort this same listing, by bestsellers and by
 * newest, and scroll down to the products; they never lead elsewhere.
 */
export function ListingBanner({
  banner,
  count,
  logo,
  basePath,
  query,
  scope,
}: {
  banner: Banner;
  /** Live number of products in the listing. */
  count?: number;
  /** Brand logo for a brand's own listing. */
  logo?: { name: string; src?: string };
  /** The listing's path, which the two re-sort cards keep. */
  basePath: string;
  query: CatalogQuery;
  /** What the listing is, for the card titles ("Bestsellers in Lattafa"). */
  scope?: string;
}) {
  const seed = hash(JSON.stringify(banner.match) + banner.title);
  const tone = TONES[seed % TONES.length];
  const motif = MOTIFS[seed % MOTIFS.length];
  const ink = tone.dark ? "text-white" : "text-brand-primary-hover";
  const soft = tone.dark ? "text-white/80" : "text-brand-muted-ink";
  const word = (scope ?? banner.title).trim().split(/\s+/).pop() ?? "";

  const resort = (sort: string) => {
    // A category page's own category is in its path, not its query.
    const qs = catalogQueryString({ ...query, sort, page: 1 }, { includeCategories: basePath === "/products" });
    return `${basePath}${qs ? `?${qs}` : ""}#products`;
  };
  const cards = [
    { sort: "bestselling", eyebrow: "Most loved", title: scope ? `Bestsellers in ${scope}` : "Bestsellers", Icon: Trophy },
    { sort: "newest", eyebrow: "Just in", title: scope ? `New in ${scope}` : "New arrivals", Icon: SparklesIcon },
  ];

  return (
    <div className="mb-5 space-y-3 sm:mb-6">
      <div
        className={`relative isolate flex min-h-[124px] items-center overflow-hidden rounded-brand-lg bg-gradient-to-br px-5 py-5 [container-type:inline-size] sm:min-h-[150px] sm:px-10 ${tone.bg}`}
      >
        <Pattern motif={motif} dark={tone.dark} />
        <Sparkles
          className={tone.dark ? "text-brand-coral" : "text-brand-primary/50"}
          points={[
            { left: "48%", top: "22%", size: 12 },
            { left: "60%", top: "74%", size: 9 },
          ]}
        />

        <div className="relative z-10 max-w-[54%] sm:max-w-[52%]">
          {banner.eyebrow && (
            <p className={`flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.28em] sm:text-[11px] ${soft}`}>
              <span aria-hidden="true" className={`h-px w-6 ${tone.dark ? "bg-brand-coral" : "bg-brand-primary"}`} />
              {banner.eyebrow}
            </p>
          )}
          <p className={`mt-1.5 text-[20px] font-semibold leading-[1.1] tracking-tight [overflow-wrap:anywhere] sm:text-[34px] ${ink}`}>{banner.title}</p>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {count !== undefined && count > 0 && (
              <span
                className={`rounded-full px-3 py-1 text-[11px] font-semibold ring-1 sm:text-xs ${
                  tone.dark ? "bg-white/15 text-white ring-white/25" : "bg-white/80 text-brand-primary-hover ring-brand-primary/15"
                }`}
              >
                {count} {count === 1 ? "product" : "products"}
              </span>
            )}
            {banner.subtitle && <span className={`hidden text-sm lg:inline ${soft}`}>{banner.subtitle}</span>}
          </div>
        </div>

        {logo ? (
          <LogoCard logo={logo} dark={tone.dark} />
        ) : (
          // The listing's key word set large in outline on the right. Sized to
          // the banner's own width and the word's length, so it always fits
          // the right-hand side and never runs under the title (it used to
          // be sized to the viewport and overlapped on phones).
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-[2%] top-1/2 -translate-y-1/2 select-none whitespace-nowrap font-heading font-bold leading-none tracking-tight text-transparent"
            style={{
              fontSize: `min(170px, ${(42 / (Math.max(word.length, 3) * 0.62)).toFixed(2)}cqw)`,
              WebkitTextStroke: `1.5px ${
                tone.dark ? "rgb(255 255 255/0.35)" : "color-mix(in srgb, var(--brand-primary, #c2445e) 30%, transparent)"
              }`,
            }}
          >
            {word}
          </span>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:gap-3">
        {cards.map(({ sort, eyebrow, title, Icon }, index) => {
          const active = query.sort === sort;
          const dark = index === 0;
          return (
            <li key={sort} className="flex">
              <Link
                href={resort(sort)}
                aria-current={active ? "page" : undefined}
                className={`group relative isolate flex w-full items-center gap-2.5 overflow-hidden rounded-brand-lg px-3 py-3 sm:gap-4 sm:px-5 sm:py-4 transition-shadow duration-300 hover:shadow-lift ${
                  dark ? "bg-gradient-to-br from-brand-600 via-brand-500 to-brand-400" : "bg-gradient-to-br from-brand-50 via-brand-tint to-brand-100 ring-1 ring-brand-primary/10"
                } ${active ? "ring-2 ring-brand-coral" : ""}`}
              >
                <Pattern motif={MOTIFS[(seed + index + 1) % MOTIFS.length]} dark={dark} small />
                <span
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full sm:h-11 sm:w-11 ${
                    dark ? "bg-white/15 text-brand-coral ring-1 ring-white/20" : "bg-white text-brand-primary shadow-subtle"
                  }`}
                >
                  <Icon className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-[9px] font-medium uppercase tracking-[0.2em] sm:text-[10px] sm:tracking-[0.24em] ${dark ? "text-white/70" : "text-brand-primary"}`}>
                    {active ? "Showing now" : eyebrow}
                  </span>
                  <span className={`line-clamp-2 block text-[13px] font-semibold leading-tight sm:truncate sm:text-lg ${dark ? "text-white" : "text-brand-primary-hover"}`}>
                    {title}
                  </span>
                </span>
                <span
                  className={`hidden h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition-transform group-hover:translate-x-0.5 sm:flex ${
                    dark ? "bg-white text-brand-primary-hover" : "bg-brand-primary text-white"
                  }`}
                >
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A brand's logo large on a white card, with an offset outline card behind it. */
function LogoCard({ logo, dark }: { logo: { name: string; src?: string }; dark: boolean }) {
  return (
    <span aria-hidden="true" className="absolute right-[5%] top-1/2 h-[72%] w-[40%] max-w-[300px] -translate-y-1/2 sm:w-[28%]">
      <span className={`absolute inset-0 translate-x-2.5 translate-y-2.5 rotate-[4deg] rounded-2xl border ${dark ? "border-white/35" : "border-brand-primary/25"}`} />
      <span className="absolute inset-0 -rotate-[3deg] rounded-2xl bg-white shadow-lift">
        {/* Inset rather than padding: vertical padding in % follows the width and squeezed the logo flat. */}
        <span className="absolute inset-x-[10%] inset-y-[14%] flex items-center justify-center">
          <BrandMark name={logo.name} logo={logo.src} className="h-full w-full mix-blend-multiply" />
        </span>
      </span>
    </span>
  );
}

/** Decorative shapes over the right side of a drawn card. */
function Pattern({ motif, dark, small = false }: { motif: Motif; dark: boolean; small?: boolean }) {
  const line = dark ? "border-white/20" : "border-brand-primary/20";
  const color = dark ? "text-white/15" : "text-brand-primary/15";
  const tint = (alpha: number) =>
    dark ? `rgb(255 255 255/${alpha})` : `color-mix(in srgb, var(--brand-primary, #c2445e) ${alpha * 100}%, transparent)`;
  const box = `pointer-events-none absolute inset-y-0 right-0 -z-10 ${small ? "w-2/5" : "w-[55%]"}`;
  switch (motif) {
    case "arches":
      return (
        <span aria-hidden="true" className={box}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className={`absolute bottom-0 rounded-t-full border-2 border-b-0 ${line}`}
              style={{ right: `${6 + i * 14}%`, width: `${40 - i * 8}%`, height: `${96 - i * 20}%` }}
            />
          ))}
        </span>
      );
    case "rings":
      return (
        <span aria-hidden="true" className={box}>
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`absolute left-[65%] top-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full border ${line}`}
              style={{ width: `${40 + i * 28}%` }}
            />
          ))}
        </span>
      );
    case "waves":
      return (
        <svg aria-hidden="true" viewBox="0 0 200 100" preserveAspectRatio="none" className={`${box} h-full ${color}`}>
          {[20, 40, 60, 80].map((y) => (
            <path key={y} d={`M0 ${y} C 50 ${y - 18}, 100 ${y + 18}, 200 ${y - 6}`} fill="none" stroke="currentColor" strokeWidth="2" />
          ))}
        </svg>
      );
    case "rays":
      return (
        <span
          aria-hidden="true"
          className={`${box} [mask-image:radial-gradient(circle_at_70%_50%,black,transparent_70%)]`}
          style={{ background: `repeating-conic-gradient(from 0deg at 70% 50%, ${tint(0.12)} 0deg 6deg, transparent 6deg 18deg)` }}
        />
      );
    case "dots":
      return (
        <span
          aria-hidden="true"
          className={`${box} [background-size:16px_16px] [mask-image:linear-gradient(to_left,black,transparent)]`}
          style={{ backgroundImage: `radial-gradient(${tint(0.3)} 1.5px, transparent 1.5px)` }}
        />
      );
  }
}
