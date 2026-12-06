/**
 * Rarevo homepage copy and imagery.
 *
 * Rarevo is a premium furniture showroom in Palakkad, Kerala, and this site is
 * its online showroom. Copy here must stay true for the business: anything
 * about delivery areas, timings, warranties or returns belongs to the shipping
 * settings and policy pages, which own those facts, and is not promised here.
 *
 * Pictures under /brand are illustrated placeholders until the showroom's own
 * photography arrives; replace them in Admin > Homepage Designer.
 */

import type { HeroSlide } from "@/theme/theme.config";

export type Tint = "blush" | "peach" | "butter" | "mint" | "sky" | "lilac";

const slide = (
  key: "living" | "bedroom" | "dining",
  copy: { label: string; href: string; ctaText: string; eyebrow: string; title: string; subtitle: string; highlights: string[] }
): HeroSlide => ({
  label: copy.label,
  href: copy.href,
  ctaText: copy.ctaText,
  copy: { eyebrow: copy.eyebrow, title: copy.title, subtitle: copy.subtitle, highlights: copy.highlights },
  artwork: {
    desktop: { src: `/brand/hero/${key}-desktop.webp`, width: 1672, height: 790, cta: { left: "6%", top: "50%" } },
    mobile: { src: `/brand/hero/${key}-mobile.webp`, width: 1024, height: 1365, cta: { left: "50%", top: "30%" } },
  },
});

export const rarevoHome = {
  /**
   * Hero banners (desktop 2.1:1, phone 3:4). Each picture keeps its empty side
   * free: left on desktop, top on phones, where the live copy sits.
   */
  slides: [
    slide("living", {
      label: "Living room furniture",
      href: "/categories/living-room",
      ctaText: "Explore living",
      eyebrow: "The living room",
      title: "Rare pieces, made to stay",
      subtitle: "Sofas, lounge chairs and tables chosen for their craft, their comfort and the years ahead.",
      highlights: ["Premium furniture", "From our Palakkad showroom"],
    }),
    slide("bedroom", {
      label: "Bedroom furniture",
      href: "/categories/bedroom",
      ctaText: "Explore bedroom",
      eyebrow: "The bedroom",
      title: "Rest, beautifully",
      subtitle: "Beds, bedside tables and wardrobes in solid timber and soft, tailored upholstery.",
      highlights: ["Solid timber frames", "Tailored upholstery"],
    }),
    slide("dining", {
      label: "Dining furniture",
      href: "/categories/dining",
      ctaText: "Explore dining",
      eyebrow: "The dining room",
      title: "Where every meal lingers",
      subtitle: "Dining tables, chairs and sideboards made for long lunches and longer conversations.",
      highlights: ["Made for long meals", "Book a private visit"],
    }),
  ] as HeroSlide[],

  ticker: [
    "Premium furniture from Palakkad",
    "Private showroom visits by appointment",
    "Members' collection for Rarevo VIPs",
    "Secure online payment",
    "Personal help choosing every piece",
  ],

  rooms: {
    eyebrow: "Shop by room",
    title: "Furnish every room",
    items: [
      { slug: "living-room", label: "Living", note: "Sofas, armchairs, tables", tint: "mint", image: "/brand/rooms/living.webp" },
      { slug: "bedroom", label: "Bedroom", note: "Beds, bedside, wardrobes", tint: "blush", image: "/brand/rooms/bedroom.webp" },
      { slug: "dining", label: "Dining", note: "Tables, chairs, sideboards", tint: "butter", image: "/brand/rooms/dining.webp" },
      { slug: "workspace", label: "Workspace", note: "Desks, chairs, bookcases", tint: "sky", image: "/brand/rooms/workspace.webp" },
      { slug: "decor-lighting", label: "Decor & lighting", note: "Lamps and mirrors", tint: "peach", image: "/brand/rooms/decor.webp" },
    ] as { slug: string; label: string; note: string; tint: Tint; image: string }[],
  },

  /** Two large cards: the showroom visit and the members' lounge. */
  split: [
    {
      eyebrow: "By appointment",
      title: "A private showroom visit",
      href: "/visit",
      cta: "Book your visit",
      tint: "mint",
      image: "/brand/home/showroom.webp",
      alt: "The Rarevo showroom, prepared for a private visit",
    },
    {
      eyebrow: "Rarevo VIP",
      title: "The members' collection",
      href: "/members",
      cta: "Enter the lounge",
      tint: "blush",
      image: "/brand/home/members.webp",
      alt: "A members' collection armchair in the Rarevo showroom",
    },
  ] as { eyebrow: string; title: string; href: string; cta: string; tint: Tint; image: string; alt: string }[],

  /** Full-width editorial banner (wide on desktop, tall on phones). */
  banner: {
    eyebrow: "New in the showroom",
    title: "Quiet luxury, for real homes",
    body: "Pieces chosen one by one for their timber, their joinery and the way they feel to live with.",
    cta: { label: "See what's new", href: "/products?sort=newest" },
    image: {
      desktop: "/brand/home/banner-wide.webp",
      mobile: "/brand/home/banner-tall.webp",
      alt: "A Rarevo lounge chair beside a timber side table",
    },
  },

  craft: {
    eyebrow: "Why Rarevo",
    title: "Chosen for craft, built for years",
    body:
      "Every piece on Rarevo is one we would put in our own homes. We look closely at the timber, the joinery and the upholstery before a design earns its place in the showroom.",
    image: { src: "/brand/home/craft.webp", alt: "Close-up of timber joinery on a Rarevo piece" },
    points: [
      { title: "Considered materials", text: "Solid timber, honest frames and fabrics that age gracefully." },
      { title: "Made to last", text: "Designs chosen to outlive trends, not follow them." },
      { title: "See it in person", text: "Book a private visit and experience a piece before it comes home." },
      { title: "Personal service", text: "Help choosing sizes, finishes and fabrics, from first look to delivery." },
    ],
  },

  story: {
    eyebrow: "Our story",
    title: "A Palakkad showroom, now open online",
    body:
      "Rarevo began as a showroom in Palakkad for people who want fewer, better pieces. This online showroom brings the same collection, and the same personal attention, to your home.",
    cta: { label: "Read our story", href: "/about" },
    image: { src: "/brand/home/story.webp", alt: "The Rarevo showroom in Palakkad" },
  },

  help: {
    title: "Need help choosing?",
    body: "Send us your room size or a photo on WhatsApp and we will suggest pieces, sizes and finishes that fit.",
    cta: "Chat on WhatsApp",
  },

  faq: {
    eyebrow: "Good to know",
    title: "Questions we are often asked",
    items: [
      {
        q: "Can I see a piece before I buy it?",
        a: "Yes. Book a private visit to our Palakkad showroom and we will have the pieces you are interested in ready for you. You can also message us on WhatsApp for more photos and details.",
      },
      {
        q: "What is the Rarevo members' collection?",
        a: "Rarevo VIP members can view and buy pieces from our members' collection, and get priority for private showroom visits. Request membership from the members' lounge and our team will be in touch.",
      },
      {
        q: "How do I pay?",
        a: "Pay securely online at checkout. Delivery options and costs are shown at checkout before you pay.",
      },
      {
        q: "Where is Rarevo based?",
        a: "Rarevo is a furniture showroom in Palakkad, Kerala.",
      },
      {
        q: "Can I return a piece?",
        a: "Please read our refund and returns policy for the full terms, and contact us as soon as possible after delivery if anything is not right.",
      },
    ],
  },
};
