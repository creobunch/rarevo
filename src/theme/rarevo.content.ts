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
  key: "corner" | "chairs" | "recliners" | "sets",
  copy: { label: string; href: string; ctaText: string; eyebrow: string; title: string; subtitle: string; highlights: string[] }
): HeroSlide => ({
  label: copy.label,
  href: copy.href,
  ctaText: copy.ctaText,
  copy: { eyebrow: copy.eyebrow, title: copy.title, subtitle: copy.subtitle, highlights: copy.highlights },
  artwork: {
    desktop: { src: `/brand/hero/${key}-banner-desktop.webp`, width: 1672, height: 790, cta: { left: "4%", top: "50%" } },
    mobile: { src: `/brand/hero/${key}-phone.webp`, width: 1024, height: 1365, cta: { left: "50%", top: "30%" } },
  },
});

export const rarevoHome = {
  /**
   * Hero banners (desktop 2.1:1, phone 3:4). Each picture keeps its empty side
   * free: left on desktop, top on phones, where the live copy sits.
   */
  slides: [
    slide("corner", {
      label: "Corner sofas",
      href: "/categories/corner-sofas",
      ctaText: "Explore corner sofas",
      eyebrow: "Corner sofas",
      title: "Rare pieces, made to stay",
      subtitle: "L-shaped sofas on wood and plywood frames, with high-density foam and pocket-spring seating.",
      highlights: ["Premium furniture", "From our Palakkad showroom"],
    }),
    slide("chairs", {
      label: "Accent chairs",
      href: "/categories/accent-chairs",
      ctaText: "Explore accent chairs",
      eyebrow: "Accent chairs",
      title: "A chair worth the corner",
      subtitle: "Wing, shell and lounge chairs in rich, high-quality fabrics.",
      highlights: ["Statement colours", "See them in our showroom"],
    }),
    slide("recliners", {
      label: "Recliners",
      href: "/categories/recliners",
      ctaText: "Explore recliners",
      eyebrow: "Recliners",
      title: "Sink in, stay a while",
      subtitle: "Single recliners and 3+1+1 recliner sets, made for long evenings at home.",
      highlights: ["Single seats and sets", "Book a private visit"],
    }),
    slide("sets", {
      label: "Sofa sets",
      href: "/categories/sofa-sets",
      ctaText: "Explore sofa sets",
      eyebrow: "Sofa sets",
      title: "The whole room, together",
      subtitle: "3+1+1, 3+2 and 2+2 sets, from carved wood classics to cane and walnut.",
      highlights: ["Made to match", "Book a private visit"],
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
    eyebrow: "Shop the collection",
    title: "Find your sofa",
    items: [
      { slug: "corner-sofas", label: "Corner sofas", note: "L-shaped, for the whole family", tint: "mint", image: "/catalog/sofas/rr827-corner-sofa-sage-1.webp" },
      { slug: "sofa-sets", label: "Sofa sets", note: "3+1+1, 3+2 and 2+2", tint: "blush", image: "/catalog/sofas/rr811-3-1-1-carved-wood-sofa-set-dove-grey-1.webp" },
      { slug: "recliners", label: "Recliners", note: "Single seats and sets", tint: "butter", image: "/catalog/sofas/rr846-single-recliner-sage-green-1.webp" },
      { slug: "accent-chairs", label: "Accent chairs", note: "Wing, shell and lounge chairs", tint: "sky", image: "/catalog/sofas/rr062-wing-chair-teal-1.webp" },
      { slug: "signature-pieces", label: "Signature pieces", note: "Curved sofas, sofa cum bed, swing", tint: "peach", image: "/catalog/sofas/rr64-curved-loveseat-burnt-orange-1.webp" },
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
      image: "/brand/home/showroom-photo.webp",
      alt: "The RR802 swivel lounge chair in ivory and teal",
    },
    {
      eyebrow: "Rarevo VIP",
      title: "The members' collection",
      href: "/members",
      cta: "Enter the lounge",
      tint: "blush",
      image: "/brand/home/members-photo.webp",
      alt: "The RR065 wing chair in ivory and tan",
    },
  ] as { eyebrow: string; title: string; href: string; cta: string; tint: Tint; image: string; alt: string }[],

  /** Full-width editorial banner (wide on desktop, tall on phones). */
  banner: {
    eyebrow: "New in the showroom",
    title: "Quiet luxury, for real homes",
    body: "Curved sofas, carved wood sets and deep recliners, chosen one by one for the way they feel to live with.",
    cta: { label: "See what's new", href: "/products?sort=newest" },
    image: {
      desktop: "/brand/home/banner-wide-photo.webp",
      mobile: "/brand/home/banner-tall-photo.webp",
      alt: "The RR756 curved sofa in ivory with its matching table",
    },
  },

  craft: {
    eyebrow: "Why Rarevo",
    title: "Chosen for craft, built for years",
    body:
      "Every piece on Rarevo is one we would put in our own homes. We look closely at the frame, the seating and the upholstery before a design earns its place in the showroom.",
    image: { src: "/brand/home/craft-photo.webp", alt: "The carved wood frame of the RR811 sofa set" },
    points: [
      { title: "Built to sit in", text: "Wood and plywood frames, high-density foam and pocket-spring seating." },
      { title: "Made to last", text: "Designs chosen to outlive trends, not follow them." },
      { title: "Quick answers on WhatsApp", text: "Send a photo of your room and we will suggest pieces, sizes and fabrics." },
      { title: "Personal service", text: "Help choosing sizes, finishes and fabrics, from first look to delivery." },
    ],
  },

  story: {
    eyebrow: "Our story",
    title: "A Palakkad showroom, now open online",
    body:
      "Rarevo began as a showroom in Palakkad for people who want fewer, better pieces. This online showroom brings the same collection, and the same personal attention, to your home.",
    cta: { label: "Read our story", href: "/about" },
    image: { src: "/brand/home/story-photo.webp", alt: "The RR101 wooden swing with cane panels" },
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
