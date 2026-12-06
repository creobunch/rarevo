/**
 * The homepage as the merchant edits it in Admin > Homepage Designer.
 *
 * Every picture is a "frame": the image plus where it is centred (focus, in
 * % of the image) and how far it is zoomed in. Hero text blocks carry their
 * own position (in % of the banner), so the merchant can drag them clear of
 * the photo's subject. Defaults are the hand-built content in rarevo.content.ts;
 * a store that never opens the designer looks exactly as it did.
 *
 * Shared by the storefront, the admin canvas and the API (validation), so it
 * holds no server-only code.
 */
import { z } from "zod";
import type React from "react";
import { rarevoHome } from "./rarevo.content";
import type { HeroSlide } from "./theme.config";

export interface ImageFrame {
  src: string;
  /** Point of the image kept in view, 0-100 (CSS object-position). */
  focusX: number;
  focusY: number;
  /** 1 = fit the frame, up to 3 = zoomed in. */
  zoom: number;
}

export interface PlacedFrame extends ImageFrame {
  /** Text block anchor on the banner, 0-100. Desktop: left edge, vertical centre. Phone: centre, top of the button. */
  textX: number;
  textY: number;
}

export type TextTone = "dark" | "light";

export interface DesignSlide {
  id: string;
  enabled: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  highlights: string[];
  ctaText: string;
  href: string;
  tone: TextTone;
  desktop: PlacedFrame;
  mobile: PlacedFrame;
}

export interface HomeDesign {
  version: 1;
  slides: DesignSlide[];
  ticker: string[];
  banner: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    body: string;
    ctaLabel: string;
    href: string;
    alt: string;
    desktop: ImageFrame;
    mobile: ImageFrame;
  };
  split: { eyebrow: string; title: string; cta: string; href: string; alt: string; image: ImageFrame }[];
  categories: { slug: string; label: string; note: string; image: ImageFrame }[];
  fabricImage: ImageFrame;
  storyImage: ImageFrame;
}

/** Fixed banner proportions; uploads of any size are cropped to these by focus + zoom. */
export const HERO_SIZES = {
  desktop: { width: 1672, height: 790 },
  mobile: { width: 1024, height: 1365 },
} as const;

const frame = (src: string, focusX = 50, focusY = 50): ImageFrame => ({ src, focusX, focusY, zoom: 1 });

/** Theme-config hero slides (hand-built artwork) in the designer's shape. */
export function heroSlidesToDesign(slides: HeroSlide[]): DesignSlide[] {
  return slides.map((slide, i) => ({
    id: `slide-${i + 1}`,
    enabled: true,
    eyebrow: slide.copy?.eyebrow ?? "",
    title: slide.copy?.title ?? slide.label,
    subtitle: slide.copy?.subtitle ?? "",
    highlights: slide.copy?.highlights ?? [],
    ctaText: slide.ctaText,
    href: slide.href,
    tone: slide.tone === "light" ? "light" : "dark",
    desktop: { ...frame(slide.artwork.desktop.src), textX: parseFloat(slide.artwork.desktop.cta.left) || 5, textY: 50 },
    mobile: { ...frame(slide.artwork.mobile.src), textX: 50, textY: parseFloat(slide.artwork.mobile.cta.top) || 30 },
  }));
}

export function defaultHomeDesign(): HomeDesign {
  return {
    version: 1,
    slides: heroSlidesToDesign(rarevoHome.slides),
    ticker: [...rarevoHome.ticker],
    banner: {
      enabled: true,
      eyebrow: rarevoHome.banner.eyebrow,
      title: rarevoHome.banner.title,
      body: rarevoHome.banner.body,
      ctaLabel: rarevoHome.banner.cta.label,
      href: rarevoHome.banner.cta.href,
      alt: rarevoHome.banner.image.alt,
      desktop: frame(rarevoHome.banner.image.desktop),
      mobile: frame(rarevoHome.banner.image.mobile),
    },
    split: rarevoHome.split.map((card) => ({
      eyebrow: card.eyebrow,
      title: card.title,
      cta: card.cta,
      href: card.href,
      alt: card.alt,
      image: frame(card.image, 50, 50),
    })),
    categories: rarevoHome.rooms.items.map((item) => ({
      slug: item.slug,
      label: item.label,
      note: item.note,
      image: frame(item.image, 50, 60),
    })),
    fabricImage: frame(rarevoHome.craft.image.src),
    storyImage: frame(rarevoHome.story.image.src, 50, 50),
  };
}

/** CSS for an <img>/<Image> with object-fit: cover inside a frame. */
export function frameStyle(f: Pick<ImageFrame, "focusX" | "focusY" | "zoom">): React.CSSProperties {
  const position = `${f.focusX}% ${f.focusY}%`;
  return {
    objectPosition: position,
    ...(f.zoom > 1.001 ? { transform: `scale(${f.zoom})`, transformOrigin: position } : {}),
  };
}

// ---------------------------------------------------------------- validation

/** Site paths, uploaded media and https images only: never javascript: or data: URLs. */
const imageSrc = z
  .string()
  .trim()
  .max(1000)
  .refine((v) => /^\/(?!\/)/.test(v) || /^https:\/\//i.test(v), "Use an uploaded image or an https:// link");
const link = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^\/(?!\/)/.test(v) || /^https:\/\//i.test(v), "Links must start with / or https://");
const pct = z.coerce.number().min(0).max(100);
const line = (max: number) => z.string().trim().max(max);

const frameSchema = z.object({ src: imageSrc, focusX: pct, focusY: pct, zoom: z.coerce.number().min(1).max(3) });
const placedSchema = frameSchema.extend({ textX: pct, textY: pct });

export const homeDesignSchema = z.object({
  version: z.literal(1),
  slides: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(40),
        enabled: z.boolean(),
        eyebrow: line(60),
        title: line(80).min(1, "Every slide needs a headline"),
        subtitle: line(200),
        highlights: z.array(line(40)).max(4),
        ctaText: line(30).min(1, "Every slide needs button text"),
        href: link,
        tone: z.enum(["dark", "light"]),
        desktop: placedSchema,
        mobile: placedSchema,
      })
    )
    .min(1, "Keep at least one hero slide")
    .max(8),
  ticker: z.array(line(80)).max(10),
  banner: z.object({
    enabled: z.boolean(),
    eyebrow: line(60),
    title: line(80),
    body: line(300),
    ctaLabel: line(30),
    href: link,
    alt: line(200),
    desktop: frameSchema,
    mobile: frameSchema,
  }),
  split: z
    .array(z.object({ eyebrow: line(60), title: line(80), cta: line(30), href: link, alt: line(200), image: frameSchema }))
    .length(2),
  categories: z
    .array(z.object({ slug: z.string().trim().max(120), label: line(40), note: line(60), image: frameSchema }))
    .max(10),
  fabricImage: frameSchema,
  storyImage: frameSchema,
});

/**
 * A stored design, upgraded onto today's defaults: anything missing or
 * invalid falls back field-by-field, so a bad save can never blank the page.
 */
export function resolveHomeDesign(stored: unknown): HomeDesign {
  const defaults = defaultHomeDesign();
  if (!stored || typeof stored !== "object") return defaults;
  const merged = { ...defaults, ...(stored as Record<string, unknown>), version: 1 as const };
  const parsed = homeDesignSchema.safeParse(merged);
  if (parsed.success) return parsed.data;
  // Keep whichever top-level blocks are valid on their own.
  const result: HomeDesign = { ...defaults };
  const shape = homeDesignSchema.shape;
  for (const key of Object.keys(shape) as (keyof HomeDesign)[]) {
    const ok = (shape[key] as z.ZodTypeAny).safeParse((merged as Record<string, unknown>)[key]);
    if (ok.success) (result as unknown as Record<string, unknown>)[key] = ok.data;
  }
  return result;
}
