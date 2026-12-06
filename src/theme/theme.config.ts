export type ProductCardVariant =
  | "classic"
  | "minimal"
  | "luxury"
  | "modern"
  | "compact"
  | "image-focused";

export interface NavigationLink {
  label: string;
  href: string;
}

export interface PromoBanner {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  ctaText: string;
  href: string;
  /** Path under /public or an absolute URL. */
  image: string;
  /** Portrait picture for phones, with room for the copy at its top. */
  mobileImage?: string;
  /** "light" for a pale photograph: dark copy and no darkening wash. */
  tone?: "light";
  /** Which side the copy sits on, for a photograph whose subject fills the other. */
  copySide?: "left" | "right";
  /** Quick links shown as chips on the department banners. */
  links?: NavigationLink[];
}

/** A portrait campaign photograph of one product; `product` is its slug. */
export interface PromoTile {
  product: string;
  /** Brand shown when the product cannot be found. */
  brand: string;
  title: string;
  image: string;
  alt: string;
}

/** A titled row of four promo tiles with a link to the whole range. */
export interface PromoRow {
  eyebrow?: string;
  title: string;
  href: string;
  ctaText: string;
  tiles: PromoTile[];
}

/**
 * A campaign banner at the top of a listing page, in the manner of the
 * marketplace storefronts. The first banner whose `match` fits the page wins:
 * a category matches its own slug or any parent's, then brand, fragrance
 * family, price key ("0-100") and sort; an empty `match` is the fallback.
 * It is drawn in code; its colourway and pattern follow from the entry itself.
 */
export interface ListingBanner {
  match: { category?: string; brand?: string; family?: string; price?: string; sort?: string };
  eyebrow?: string;
  title: string;
  subtitle?: string;
}

/** A styled still life of one product, shown with its live price; `product` is its slug. */
export interface SpotlightItem {
  product: string;
  /** Brand shown when the product cannot be found. */
  brand: string;
  title: string;
  /** One true line about what is in it. */
  story: string;
  image: string;
  alt: string;
}

/** A titled set of product still lifes with a link to the whole range. */
export interface SpotlightSection {
  eyebrow?: string;
  title: string;
  href: string;
  ctaText: string;
  items: SpotlightItem[];
}

/**
 * Offer banners drawn in code rather than artwork. Each renders only while
 * the store's settings make it true: the free-delivery amount is the
 * shipping settings' own threshold, and the coupon must be active and
 * promoted in Admin → Settings (`growth.promoted_coupons`).
 */
export interface OfferContent {
  freeDelivery?: { eyebrow: string; subtitle: string; ctaText: string; href: string };
  coupon?: { code: string; eyebrow: string; subtitle: string };
}

/**
 * Homepage merchandising copy and imagery. Marketing claims (delivery
 * promises, offers) differ per client and must be true for the deployment,
 * so they live here rather than in the components that render them.
 */
/** A point on a picture, as percentages of its width and height. */
export interface ArtworkPoint {
  left: string;
  top: string;
}

/**
 * Hero artwork with the copy set into the picture itself. Each picture is
 * shown uncropped at its own aspect ratio, so the call-to-action can sit at a
 * fixed point on it; the hero's title and subtitle still render as text for
 * screen readers and search engines.
 */
export interface HeroArtwork {
  desktop: { src: string; width: number; height: number; cta: ArtworkPoint };
  mobile: { src: string; width: number; height: number; cta: ArtworkPoint };
}

/** One banner in the hero slider. */
export interface HeroSlide {
  /** What the artwork says, read to screen readers in place of the picture. */
  label: string;
  ctaText: string;
  href: string;
  artwork: HeroArtwork;
  /**
   * Copy set as live text over artwork that carries none, stacked above the
   * call-to-action at its point on each picture. Absent means the copy is in
   * the picture.
   */
  copy?: { eyebrow?: string; title: string; subtitle?: string; highlights?: string[] };
  /** "light" sets white copy, for artwork with a dark panel behind the text. */
  tone?: "light" | "dark";
}

export interface HomeContent {
  /** `slides` replaces the photo-and-text hero with a slider of artwork. */
  hero: PromoBanner & { imageAlt: string; slides?: HeroSlide[] };
  /** Short reassurance lines scrolled under the hero. */
  ticker: string[];
  /** Optional pair of department banners (say, perfumes and cosmetics) under the brand strip. */
  departments?: [PromoBanner, PromoBanner];
  /** Optional row of category tiles under the department banners. */
  categories?: PromoBanner[];
  /** Optional full-width photograph with centred copy over it, between the product rails. */
  feature?: PromoBanner;
  /**
   * Optional rows of four model-and-product tiles, placed between the
   * product rails in order (first, second, third slot).
   */
  promoRows?: PromoRow[];
  /** Optional full-width photograph with centred copy, after the rails. */
  story?: PromoBanner;
  /** Optional second full-width banner of the same kind, nearer the foot. */
  secondFeature?: PromoBanner;
  /** Pair of half-width banners near the foot of the page. */
  duo: [PromoBanner, PromoBanner];
  /**
   * Optional "shop by fragrance family" circles. `name` must match the
   * family values products carry in metadata.fragrance.families; a family
   * with no products is hidden.
   */
  fragranceFamilies?: { title: string; families: { name: string; image: string }[] };
  /**
   * Optional row of round category links, by category slug. The photo is the
   * category's own image (admin or migration data); a category that does not
   * exist, is inactive or has no image is left out.
   */
  categoryCircles?: { title: string; slugs: string[] };
  /** Optional pair of service cards (wholesale, sourcing on request) near the foot. */
  services?: (Omit<PromoBanner, "image"> & { image?: string })[];
  /** Optional offer banners drawn in code (free delivery, a welcome coupon). */
  offers?: OfferContent;
  /** Optional grid of skincare still lifes, one large and four small. */
  ingredients?: SpotlightSection;
  /** Optional row of tall perfume still lifes, each with its notes. */
  scents?: SpotlightSection;
  /** Optional "shop by budget" tiles, one per price ceiling; empty ones are hidden. */
  budgets?: { eyebrow?: string; title: string; ceilings: number[] };
  /** Optional grid of brands with their largest live markdown. */
  brandDeals?: { eyebrow?: string; title: string; limit: number };
  /** Optional dark band of the highest-priced products, each framed in an arch. */
  luxe?: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    href: string;
    ctaText: string;
    limit: number;
    /** Styled photographs by product slug, shown in the arch instead of the packshot. */
    photos?: Record<string, { src: string; alt: string }>;
  };
  /** Optional annotated perfume: a still life with the product's own notes pinned around it. */
  anatomy?: { eyebrow?: string; title: string; product: string; brand: string; image: string; alt: string };
  /** Optional numbered routine; each step is a category with a featured product still life. */
  routine?: {
    eyebrow?: string;
    title: string;
    steps: { label: string; tip: string; href: string; product: string; image: string; alt: string }[];
  };
  /** Optional wide editorial banner with a collage of three pictures. */
  collage?: {
    eyebrow?: string;
    title: string;
    subtitle: string;
    ctaText: string;
    href: string;
    images: { src: string; alt: string }[];
  };
  /** Optional newsletter banner over a photograph whose left side is clear. */
  newsletter?: { eyebrow?: string; title: string; subtitle: string; image: string };
  /**
   * Optional small banners drawn in code. An `href` of "whatsapp" becomes the
   * store's WhatsApp link (NEXT_PUBLIC_STORE_WHATSAPP); without one that banner is hidden.
   */
  serviceBanners?: {
    icon: "chat" | "truck" | "sparkle";
    eyebrow: string;
    title: string;
    subtitle: string;
    ctaText: string;
    href: string;
  }[];
  /**
   * Optional row of store promises with icons. `freeDelivery` items take their
   * amount from the shipping settings and are hidden without a threshold.
   */
  benefits?: { icon: "truck" | "shield" | "lock" | "package" | "chat"; title: string; subtitle: string; freeDelivery?: boolean }[];
  /** Optional row of model photographs, one fragrance per occasion, by product slug. */
  occasions?: {
    eyebrow?: string;
    title: string;
    items: { label: string; line: string; product: string; image: string; alt: string }[];
  };
  /**
   * Optional "shop by skin concern" cards. `concern` must match a tag in
   * `catalog.concerns`; each card links to that filter and shows how many
   * products carry it, with one featured product by slug.
   */
  concerns?: {
    eyebrow?: string;
    title: string;
    items: { concern: string; label: string; tip: string; product: string; image: string; alt: string }[];
  };
  /** Optional big round links to categories by slug (say, women, men, unisex), using each category's photo. */
  audienceCircles?: { eyebrow?: string; title: string; slugs: { slug: string; label: string }[] };
}

export interface ThemeConfig {
  brand: {
    name: string;
    /** Logo for light surfaces. Without one the header sets the name as text. */
    logoUrl?: string;
    /** Logo for dark surfaces such as the footer. */
    logoOnDarkUrl?: string;
    faviconUrl?: string;
    tagline?: string;
    /**
     * Optional two-line wordmark lockup for the header, for a brand whose
     * logotype is set differently from its plain name. `name` stays the
     * canonical identity used for SEO, schema.org and page titles; this only
     * changes how the header draws it. Omitted, the header falls back to
     * name over tagline, which is the behaviour every existing store has.
     */
    wordmark?: {
      primary: string;
      secondary?: string;
      /** Letter-spacing for the secondary line, e.g. "0.5em". */
      secondaryTracking?: string;
    };
  };
  colors: {
    /** Primary action colour. One hot accent, reserved for CTAs. */
    primary: string;
    /** Deep neutral for secondary buttons, the footer and the header wordmark. */
    secondary: string;
    accent: string;
    /** Primary text. A dense blue-charcoal, not pure black. */
    ink: string;
    /** Secondary text: product names, helper copy. */
    mutedInk: string;
    surface: string;
    /** Section backgrounds and inactive chips. */
    subtle: string;
    muted: string;
    border: string;
    /** Ratings and in-stock states. */
    rating: string;
    /** Discount percentages and offer copy. */
    discount: string;
    /** Scarcity messaging. Deliberately distinct from `discount`. */
    urgent: string;
  };
  typography: {
    fontHeading: string;
    fontBody: string;
    /**
     * Typeface for the header wordmark only. A store can run a conventional
     * marketplace typeface for every control and label while keeping its own
     * logotype - the logo is brand identity, the interface is convention.
     * Omitted, the wordmark falls back to `fontHeading`.
     */
    fontWordmark?: string;
  };
  /**
   * Storefront navigation. Category slugs differ per client, so this belongs
   * in per-client theme configuration and never hard-coded into components.
   */
  navigation: NavigationLink[];
  /** Utility links in the top bar, right-aligned as on Cedar. */
  topBarLinks: NavigationLink[];
  /** The search overlay's prompt and the suggestions shown before typing. */
  search: {
    placeholder: string;
    /** Real catalog terms. Each runs as a search, so each must find products. */
    suggestions: string[];
  };
  /**
   * Logo per brand, keyed by the brand name exactly as products carry it.
   * Brands without an entry show their name set in type, so a new brand
   * never breaks the menu.
   */
  brandLogos: Record<string, string>;
  /**
   * Catalog filters driven by product tags. `concerns` are offered as a
   * "Concern" filter, in this order; one no listed product carries is hidden.
   */
  catalog?: { concerns?: string[]; banners?: ListingBanner[] };
  home: HomeContent;
  styling: {
    borderRadius: string; // e.g. '4px', '8px', '0px'
    productCardVariant: ProductCardVariant;
    headerSticky: boolean;
    announcementBar: {
      enabled: boolean;
      text: string;
      link?: string;
    };
  };
}

/**
 * Rarevo theme: a premium furniture showroom from Palakkad, online.
 *
 * Colours come from the logo (sage #79915C) and mirror the tokens in
 * globals.css, which ThemeProvider re-applies at runtime, so the two must stay
 * in step. Sage is decorative; the deep sage carries text and actions at AA.
 *
 * The homepage is composed in src/app/(storefront)/page.tsx from the sections
 * in src/components/storefront/rarevo/; its copy lives in
 * src/theme/rarevo.content.ts. The `home` block below only feeds the shared
 * header (ticker) and the engine's optional sections, which stay off.
 */
export const defaultThemeConfig: ThemeConfig = {
  brand: {
    name: process.env.NEXT_PUBLIC_STORE_NAME || "Rarevo",
    tagline: process.env.NEXT_PUBLIC_STORE_TAGLINE || "Premium Furniture",
    logoUrl: "/brand/rarevo-logo.svg",
    logoOnDarkUrl: "/brand/rarevo-logo-stacked-on-dark.svg",
    faviconUrl: "/brand/rarevo-mark.svg",
  },
  colors: {
    primary: "#637a4b",
    secondary: "#637a4b",
    accent: "#79915c",
    ink: "#2b2e28",
    mutedInk: "#5d6158",
    surface: "#ffffff",
    subtle: "#f6f2ea",
    muted: "#ede6d9",
    border: "#e4dccd",
    rating: "#b8862b",
    discount: "#a4512b",
    urgent: "#a4512b",
  },
  typography: {
    fontHeading: "var(--font-display), Georgia, serif",
    fontBody: "var(--font-text), system-ui, sans-serif",
    fontWordmark: "var(--font-display), Georgia, serif",
  },
  navigation: [
    { label: "Members", href: "/members" },
    { label: "Visit the showroom", href: "/visit" },
  ],
  topBarLinks: [
    { label: "Book a private visit", href: "/visit" },
    { label: "Members' lounge", href: "/members" },
    { label: "Track order", href: "/track-order" },
    { label: "Contact", href: "/contact" },
  ],
  search: {
    placeholder: "Search sofas, recliners, chairs...",
    suggestions: ["Corner sofa", "Recliner", "Sofa set", "Wing chair", "Swing", "Sofa cum bed"],
  },
  brandLogos: {},
  catalog: {
    banners: [
      { match: { category: "corner-sofas" }, eyebrow: "Corner sofas", title: "Room for everyone", subtitle: "L-shaped sofas on wood and plywood frames, with pocket-spring seating" },
      { match: { category: "sofa-sets" }, eyebrow: "Sofa sets", title: "The whole room, together", subtitle: "3+1+1, 3+2 and 2+2 sets made to match" },
      { match: { category: "recliners" }, eyebrow: "Recliners", title: "Put your feet up", subtitle: "Single recliners and recliner sofa sets for deep, easy comfort" },
      { match: { category: "accent-chairs" }, eyebrow: "Accent chairs", title: "A chair for every corner", subtitle: "Wing, shell and lounge chairs in rich fabrics" },
      { match: { category: "signature-pieces" }, eyebrow: "Signature pieces", title: "Pieces that start a conversation", subtitle: "Curved sofas, a loveseat, a sofa cum bed and a wooden swing" },
      { match: { category: "living-room" }, eyebrow: "Living room", title: "Rooms made for gathering", subtitle: "Sofas, lounge chairs and tables chosen to be lived with for years" },
      { match: { category: "sofas" }, eyebrow: "Sofas", title: "Sit down, stay longer", subtitle: "Deep seats, honest frames and upholstery that ages well" },
      { match: { category: "armchairs" }, eyebrow: "Armchairs", title: "A chair for every corner", subtitle: "Lounge, swivel and easy chairs with a quiet presence" },
      { match: { category: "bedroom" }, eyebrow: "Bedroom", title: "Calm, restful bedrooms", subtitle: "Beds, bedside tables and wardrobes in solid timber and soft upholstery" },
      { match: { category: "dining" }, eyebrow: "Dining", title: "Tables worth gathering around", subtitle: "Dining tables, chairs and sideboards for long meals and longer conversations" },
      { match: { category: "workspace" }, eyebrow: "Workspace", title: "A study that works beautifully", subtitle: "Desks, chairs and bookcases for focused, comfortable hours" },
      { match: { category: "decor-lighting" }, eyebrow: "Decor & lighting", title: "The finishing touches", subtitle: "Lamps and mirrors that complete a room" },
      { match: { sort: "newest" }, eyebrow: "Just arrived", title: "New in the showroom", subtitle: "The latest pieces to reach Rarevo" },
      { match: {}, eyebrow: "Premium furniture", title: "Rare pieces, made to last", subtitle: "Furniture from our Palakkad showroom, delivered to your home" },
    ],
  },
  home: {
    hero: {
      eyebrow: "Premium furniture",
      title: "Rare pieces, made to last",
      subtitle: "Furniture from our Palakkad showroom, delivered to your home.",
      ctaText: "Explore the collection",
      href: "/products",
      image: "/brand/hero/corner-banner-desktop.webp",
      imageAlt: "A Rarevo living room",
    },
    ticker: [
      "Premium furniture from our Palakkad showroom",
      "Private showroom visits by appointment",
      "Members' collection for Rarevo VIPs",
      "Secure online payment",
    ],
    duo: [
      { title: "Living room", ctaText: "Shop living", href: "/categories/living-room", image: "/brand/rooms/living.webp" },
      { title: "Bedroom", ctaText: "Shop bedroom", href: "/categories/bedroom", image: "/brand/rooms/bedroom.webp" },
    ],
  },
  styling: {
    borderRadius: "6px",
    productCardVariant: "luxury",
    headerSticky: true,
    announcementBar: {
      enabled: false,
      text: "",
      link: "/products",
    },
  },
};
