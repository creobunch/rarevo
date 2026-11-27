# 🎨 Theming & Visual Presentation Engine

The theme engine enables digital agencies to transform the visual presentation of a store from minimal Scandinavian apparel to luxury jewellery, bakery, or streetwear without altering any commerce logic.

---

## 1. CSS Variable Token Inversion

Tailwind CSS styles throughout the application are bound to dynamic CSS custom properties:

```css
:root {
  --brand-primary: #c2445e;
  --brand-secondary: #7d2439;
  --brand-accent: #ffa087;
  --brand-surface: #fffdf9;
  --brand-subtle: #fdf9ef;
  --brand-border: #efe6da;
  --brand-radius: 8px;
  --font-heading: 'Poppins', system-ui, sans-serif;
  --font-body: 'Poppins', system-ui, sans-serif;
}
```

The full set, with the reasoning for each, is in `src/app/globals.css`; the
Tailwind fallbacks in `tailwind.config.ts` mirror it.

The `ThemeProvider` component injects these properties at runtime from either `src/theme/theme.config.ts` or database `store_settings`.

---

## 2. ProductCard

The default grid card (any variant other than `minimal` and `compact`) follows
the Cedar Cosmetics layout: a square photograph on a soft tile, one pill badge
top-left (sold out, then a real markdown as "N% off", then the merchandising
badge), the wishlist heart top-right, an uppercase two-line name, the brand in
grey, was/now price and an always-visible "Add to cart" pill.

- `minimal`: text below the image, no controls.
- `compact`: image-left tile with name and price, used by "Recently viewed".

---

## 3. Homepage

`src/app/(storefront)/page.tsx` composes the page in the Cedar order:

1. Hero with a reassurance ticker along its foot (`HomeHero`).
2. Brand tiles for every brand the catalog stocks, scrolling sideways, built
   by `ProductService.getBrands()` and cached for ten minutes
   (`src/lib/cache/brands.ts`).
   Then, when `home.departments` is set, a pair of department banners (for
   example Perfumes and Cosmetics) linking to those category pages.
   Rows of round links (`CircleLinks`) come from `home.fragranceFamilies` and
   `home.categoryCircles` (category slugs; the photo is the category's own
   `image_url`, and a category without one is left out). `home.services` adds
   a pair of plain cards near the foot, such as wholesale and "request a
   product".
   `home.promoRows` adds up to three rows of four portrait campaign tiles
   (`PromoTiles`), one between each pair of product rails. Each tile names a
   product slug; the tile shows that product's brand logo and live price
   (with the "% off" badge from its compare-at price) and links to it. A
   tile whose product is missing keeps its picture and links to the row.
   `feature`, `story` and `secondFeature` full-width banners are optional and
   still render when set.
   Optional bands in `src/components/storefront/sections/OfferSections.tsx`,
   each hidden when it has nothing true to show:
   - `home.offers`: code-drawn offer banners (`OfferBanners` under the brand
     strip, `CouponStrip` lower down). The free-delivery amount is the
     shipping settings' own `free_threshold`; the coupon banner shows only
     while `offers.coupon.code` is active and listed in Admin → Settings
     `growth.promoted_coupons`, and its value is the coupon's own.
   - `home.ingredients` and `home.scents`: styled still lifes of real
     products by slug, a bento grid and a row of tall cards, with live
     prices; scent cards list one top, heart and base note from the
     product's `metadata.fragrance`.
   - `home.budgets`: "shop by budget" tiles per price ceiling, linking to
     `/products?price=0-N`, with the count of products under it.
   - `home.brandDeals`: the brands with the most products and each one's
     deepest live compare-at markdown.
   `home.departments` renders through `DepartmentBanners`: a frosted card
   with eyebrow, title, subtitle, the department's live product and brand
   counts (over its category subtree) and chips from each banner's `links`.
   More optional bands in `sections/MoreSections.tsx`:
   - `home.anatomy`: one perfume with its top, heart and base notes and
     family pinned around a still life, from `metadata.fragrance`.
   - `home.routine`: numbered steps, each a category link with a featured
     product's name and live price.
   - `home.collage`: wide banner with three framed photographs.
   - `home.serviceBanners`: small code-drawn banners; `href: "whatsapp"`
     uses `NEXT_PUBLIC_STORE_WHATSAPP` and hides without it.
   - `home.benefits`: icon row of store promises; a `freeDelivery` item
     takes the shipping threshold and hides without one.
   - `home.newsletter`: the sign-up form (`NewsletterSignup tone="light"`)
     over a photograph.
   - `home.occasions`: tall model photographs, one fragrance per occasion,
     with the product's live price.
   - `home.audienceCircles`: big round links to categories by slug, using
     each category's own `image_url`.
   Listing pages (`/categories/[slug]` and `/products` without a search)
   show a campaign banner from `catalog.banners` (`ListingBanner`): the
   first whose `match` fits — the category or any parent, then brand,
   family, price key and sort; an empty `match` is the fallback. A banner
   without an `image` is drawn in code. Banner photos are 3:1 with the
   subject on the side opposite `copySide`; phones crop to that side and
   put the copy under the picture. `catalog.tiles` adds smaller linked
   tiles under the banner, picked by the same `match` rules; a tile
   without a `title` shows its picture as it is, for art with its own words.
   When a photo in `public/` is replaced, give it a new file name: Next's
   image optimiser and browsers cache by URL, so an overwritten file can
   keep serving the old picture.
   `Sparkles`, `Glare` and `Sheen` (`sections/Sparkles.tsx`) are the
   decorative twinkle, sweeping light streak and slow glaze; all stop for
   reduced motion.
3. Recently viewed (returning visitors only).
4. Best sellers, then a carousel from the best-stocked brand.
5. Editorial banner (`FeatureBanner`).
6. New arrivals grid with "Load more products".
7. The merchant's own sections from `/admin/homepage`, via
   `<DynamicSectionRenderer />` (`categories`, `featured_products`, `banner`,
   `testimonials`, `newsletter`). A `hero` section set there replaces the
   theme hero instead of adding a second one. Featured products with nothing
   featured render nothing.
8. Two half-width banners (`DuoBanners`).

Hero, ticker and banner copy and images live in the `home` block of
`src/theme/theme.config.ts`, because they are marketing claims that must be
true for the deployment. `topBarLinks` sets the utility links above the
header, and `brand.logoUrl` / `brand.logoOnDarkUrl` set the header and footer
logos (the name is set as text when they are absent).

## Header menus and search

The header's "Shop by category" and "Brands" menus are built from the catalog:
top-level categories (for example two departments, Perfumes and Cosmetics) with
the categories beneath them, and the brands products carry. Hovering a top
category shows every category products are filed in under it (a deeper tree is
flattened to its leaves) as picture tiles using each category's `image_url`,
then the logos of the brands stocked anywhere inside it. "Shop all" shows every
brand. Logos come from `brandLogos` in `theme.config.ts`, keyed by the
brand name exactly as products carry it, with files under `public/brands/`; a
brand with no entry shows its name set in type.

`search.placeholder` and `search.suggestions` set the search overlay's prompt
and the "Popular searches" chips. Each suggestion runs as a search, so each
must match real products.

## Currency sign

`formatPrice` prints the store currency's sign. For AED that is the dirham
sign (U+20C3), which most systems cannot draw yet, so `globals.css` loads a
one-glyph web font for that codepoint only and the Tailwind `font-body` /
`font-heading` stacks list it first. A `NEXT_PUBLIC_DEFAULT_CURRENCY_SYMBOL`
equal to the ISO code ("AED") is treated as unset. Email passes
`{ plain: true }` and keeps the ISO code, since mail clients do not load the
font.

---

## 4. Zevaa palette

From the Zevaa brand guidelines: Rose `#D2506A`, Coral `#FFA087`, Ivory
`#FDF9EF`, Poppins. How they map onto the tokens:

| Token | Value | Use |
|-------|-------|-----|
| `--brand-rose` | `#d2506a` | The printed Rose; logo and decoration |
| `--brand-primary` | `#c2445e` | UI rose, one step deeper so white text passes WCAG AA (4.66:1) |
| `--brand-secondary` | `#7d2439` | Raspberry: top bar, footer, dark pills (Cedar's deep green) |
| `--brand-coral` / `--brand-accent` | `#ffa087` | Discount badges, newsletter button, ticker dots; never body text |
| `--brand-subtle` / `--brand-ivory` | `#fdf9ef` | Page ground |
| `--brand-surface` | `#fffdf9` | Cards; pure white is not a Zevaa colour |
| `--brand-tint` | `#fbeff0` | Header band, feature banner |

The logos in `public/brand/` are traced from the vector artwork in the brand
guidelines PDF. The hero and banner photographs are AI-generated (ChatGPT) in
the brand palette, unbranded and text-free, and stand in until the client
supplies campaign photography.

Every brand colour accepts Tailwind opacity modifiers (`bg-brand-ink/40`):
`tailwind.config.ts` mixes the CSS variable with transparent, since Tailwind
cannot split a variable into channels.

Icons are Lucide (`lucide-react`). `src/components/icons.tsx` adds the one
glyph Lucide lacks, a hand-drawn `PerfumeBottle` used in the homepage marquee
and brand tiles.

The homepage hero can be a slider of artwork banners (`home.hero.slides`),
each with the headline set into the picture: a 3:1 landscape for tablet and
desktop, so the banner and marquee fit a laptop screen, and a 4:5 portrait for
phones. Each picture is shown uncropped with its button placed at a percentage
point on it. A row of dashes under the banner fills over six seconds and moves
the slider on; it pauses on hover or keyboard focus and never auto-advances for
reduced motion. Each slide's `label` is read to screen readers in place of the
picture. A hero configured in the admin uses the plain photo-and-text layout.