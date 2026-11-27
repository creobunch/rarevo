/**
 * Little Cherries homepage copy and imagery.
 *
 * Every claim here must stay true for the store: the 100% cotton fabric and the
 * 2-8 age range come from the client's own product data; delivery is UAE-only
 * per the client's shipping policy. Anything about fees, timings or returns is
 * left to the shipping settings and policy pages, which own those facts.
 */

import type { HeroSlide } from "@/theme/theme.config";

export type Candy = "blush" | "peach" | "butter" | "mint" | "sky" | "lilac";

export const kidsHome = {
  /**
   * Auto-swapping hero banners (desktop 2.2:1, phone 3:4). Each picture keeps
   * its empty side free: left on desktop, top on phones, where the live copy
   * sits. `cta` is where the button goes on each picture.
   */
  slides: (["girls", "boys", "coords"] as const).map((key) => {
    const copy = {
      girls: {
        label: "Girls' cotton dresses",
        href: "/categories/girls",
        ctaText: "Shop girls",
        copy: {
          eyebrow: "Girls · Ages 2 to 8",
          title: "Twirl-ready dresses",
          subtitle: "Soft 100% cotton frocks in prints she'll love, for play days and party days.",
          highlights: ["100% cotton", "Sizes 2 to 8"],
        },
      },
      boys: {
        label: "Boys' polo, cargo and tee sets",
        href: "/categories/boys",
        ctaText: "Shop boys",
        copy: {
          eyebrow: "Boys · Ages 2 to 8",
          title: "Sets ready for adventure",
          subtitle: "Polos, cargos and tees in breathable cotton, made for climbing, running and exploring.",
          highlights: ["Matching sets", "Breathable cotton"],
        },
      },
      coords: {
        label: "Matching co-ord sets",
        href: "/categories/unisex",
        ctaText: "Shop co-ords",
        copy: {
          eyebrow: "New in · Co-ord sets",
          title: "Matching sets, made for play",
          subtitle: "Tops and shorts designed together, so getting dressed is the easy part.",
          highlights: ["Delivery across the UAE", "Sizing help on WhatsApp"],
        },
      },
    }[key];
    return {
      ...copy,
      artwork: {
        desktop: { src: `/brand/hero/${key}-desktop.webp`, width: 1672, height: 790, cta: { left: "5%", top: "50%" } },
        mobile: { src: `/brand/hero/${key}-mobile.webp`, width: 1024, height: 1365, cta: { left: "50%", top: "30%" } },
      },
    };
  }) as HeroSlide[],

  ticker: [
    "100% cotton, soft on little skin",
    "Sizes for ages 2 to 8",
    "Delivery across the UAE",
    "Sizing help on WhatsApp",
    "Prints they'll want to wear every day",
  ],

  categories: {
    eyebrow: "Shop by style",
    title: "Something for every little adventure",
    items: [
      { slug: "dresses", label: "Dresses", note: "Twirl-ready frocks", candy: "blush", image: "/brand/home/cat-dresses.webp" },
      { slug: "co-ord-sets", label: "Co-ord sets", note: "Matching top to toe", candy: "lilac", image: "/brand/home/cat-coords.webp" },
      { slug: "polo-sets", label: "Polo sets", note: "Polo and cargo shorts", candy: "mint", image: "/brand/home/cat-polo.webp" },
      { slug: "cargo-sets", label: "Cargo sets", note: "Full sleeves, full play", candy: "sky", image: "/brand/home/cat-cargo.webp" },
      { slug: "t-shirts", label: "T-shirts", note: "Tees with a story", candy: "butter", image: "/brand/home/cat-tees.webp" },
    ] as { slug: string; label: string; note: string; candy: Candy; image: string }[],
  },

  ages: {
    eyebrow: "Shop by age",
    title: "Find their size",
    subtitle: "Every style comes in five sizes. Pick one to see what's in stock.",
    sizes: [
      { value: "2-3Y", label: "2–3", candy: "blush" },
      { value: "3-4Y", label: "3–4", candy: "butter" },
      { value: "4-5Y", label: "4–5", candy: "mint" },
      { value: "5-6Y", label: "5–6", candy: "sky" },
      { value: "7-8Y", label: "7–8", candy: "lilac" },
    ] as { value: string; label: string; candy: Candy }[],
  },

  split: [
    {
      eyebrow: "For girls",
      title: "Dresses made for twirling",
      href: "/categories/girls",
      cta: "Shop girls",
      candy: "blush",
      image: "/brand/home/girls.webp",
      alt: "Girl in the Little Cherries Apricot Dots dress",
    },
    {
      eyebrow: "For boys",
      title: "Sets ready for adventure",
      href: "/categories/boys",
      cta: "Shop boys",
      candy: "sky",
      image: "/brand/home/boys.webp",
      alt: "Boy in the Little Cherries Rocket Rush cargo set",
    },
  ] as { eyebrow: string; title: string; href: string; cta: string; candy: Candy; image: string; alt: string }[],

  /** Full-width editorial banner (art-directed: wide on desktop, tall on phones). */
  banner: {
    eyebrow: "The cotton edit",
    title: "Little outfits, big adventures",
    body: "Soft 100% cotton prints in sizes 2 to 8, made for play days, outings and every moment in between.",
    cta: { label: "Shop new in", href: "/products?sort=newest" },
    image: {
      desktop: "/brand/home/banner-wide.webp",
      mobile: "/brand/home/banner-tall.webp",
      alt: "Little Cherries cotton outfits laid out with cherries and wooden toys",
    },
  },

  fabric: {
    eyebrow: "Why parents choose us",
    title: "Soft enough for every somersault",
    body:
      "Kids live in their clothes, so we make them from 100% cotton: breathable in the UAE heat, gentle on sensitive skin and easy to wash after a day of play.",
    image: { src: "/brand/home/fabric.webp", alt: "Close-up of a Little Cherries cotton print with a bow" },
    points: [
      { title: "100% cotton", text: "Breathable fabric that stays soft wash after wash." },
      { title: "Prints with personality", text: "Dinos, cherries, rockets and hearts they'll love to show off." },
      { title: "Coordinated sets", text: "Tops and bottoms designed together, so dressing is easy." },
      { title: "Sizes 2 to 8", text: "Five sizes per style, with help choosing on WhatsApp." },
    ],
  },

  story: {
    eyebrow: "Our philosophy",
    title: "Every child deserves clothes as full of life as they are",
    body:
      "Thoughtfully designed for their adventures, everyday moments and growing personalities, our pieces combine modern comfort with timeless quality. From casual play to special occasions, Little Cherries keeps them stylish, comfortable and confident, every step of the way.",
    cta: { label: "Read our story", href: "/about" },
    image: { src: "/brand/home/story.webp", alt: "Children walking together in Little Cherries outfits" },
  },

  help: {
    title: "Not sure which size?",
    body: "Send us your child's age and height on WhatsApp and we'll help you pick the right fit.",
    cta: "Chat on WhatsApp",
  },

  faq: {
    eyebrow: "Good to know",
    title: "Questions parents ask",
    items: [
      {
        q: "What ages do Little Cherries clothes fit?",
        a: "Our outfits come in five sizes for ages 2 to 8: 2–3 years, 3–4 years, 4–5 years, 5–6 years and 7–8 years. See the size guide for measurements, or message us on WhatsApp for help.",
      },
      {
        q: "What fabric are the clothes made from?",
        a: "Our dresses, T-shirts and sets are made from 100% cotton, which keeps them soft, breathable and comfortable for everyday wear in the UAE climate.",
      },
      {
        q: "Do you deliver across the UAE?",
        a: "Yes. We deliver to all seven emirates. Delivery options, costs and estimated times are shown at checkout before you pay.",
      },
      {
        q: "Where is Little Cherries based?",
        a: "Little Cherries is based in Mohamed Bin Zayed City (MBZ), Abu Dhabi, United Arab Emirates.",
      },
      {
        q: "Can I exchange a size that doesn't fit?",
        a: "Please contact us as soon as possible after delivery. Unworn items with their tags can be considered for exchange; see our refund and returns policy for the full terms.",
      },
      {
        q: "How should I wash cotton kids' clothes?",
        a: "Wash inside out in cold or lukewarm water with similar colours and avoid tumble drying on high heat. This keeps the cotton soft and the prints bright.",
      },
    ],
  },
};
