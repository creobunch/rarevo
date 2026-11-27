# Little Cherries: build status and handoff

Client store for **Little Cherries**, premium kids wear (ages 2–8), Mohamed Bin
Zayed City (MBZ), Abu Dhabi. Phone and WhatsApp +971 56 557 5999. Old site:
https://littlecherries.ae (Shopify). Built from the Zevaa engine
(github.com/favazmk/zevaa-ecommerce, remote `zevaa`): Next.js 15 + MySQL/MariaDB,
self-hosted on Hostinger Node.js like Zevaa.

## What is built

**Brand and design system**
- Tokens from the logo in `src/app/globals.css`, `tailwind.config.ts`,
  `src/theme/theme.config.ts`: cherry #D6001C, leaf #64A70B, ink #1E1A1B,
  milk/blush grounds, pastel `candy-*` tints, soft radii.
- Type: Fraunces (SOFT 100, WONK) display + Nunito body via `next/font`.
- Logos traced from the client's vector PDFs: `public/brand/little-cherries-*.svg`.
- Hand-drawn doodle accents: `src/components/storefront/kids/Doodles.tsx`.

**Storefront**
- Homepage (`src/app/(storefront)/page.tsx`, sections in
  `src/components/storefront/kids/KidsSections.tsx`, copy in
  `src/theme/kids.content.ts`): scrapbook hero, promise ticker, shop by style,
  shop by age, product rails, girls/boys split, fabric story, philosophy band,
  FAQ with FAQPage schema, WhatsApp sizing help.
- Header: one menu per audience (Girls, Boys, Unisex) with style tiles and age
  shortcuts. Footer: kids promises and the "Site by Web Branding" credit.
- Pages: Our story (`/about`), Size guide (`/size-guide`, typical heights per
  age, labelled approximate). Wholesale and request-a-product redirect to Contact.
- Every native `<select>` is the custom accessible `src/components/ui/select.tsx`.

**Admin**
- Same engine admin, re-skinned: Tailwind `slate`/`emerald` remapped to brand
  neutrals and the logo leaf; sidebar with the logo and cherry accents.
- Removed a hardcoded "+14.2% this month" on the overview (also in Zevaa).

**Catalogue and photos**
- `data/catalog/little-cherries-catalog.csv`: 40 products from the client's own
  data, sizes 2-3Y, 3-4Y, 4-5Y, 5-6Y, 7-8Y (placeholder stock 10 each).
- Categories: Girls > Dresses; Boys > T-Shirts, Polo Sets, Cargo Sets;
  Unisex > Co-ord Sets (`data/catalog/categories.sql` for names, order, copy, images).
- Photos from the client's Google Drive ("Little cherries Product images"):
  styled flat lays, outdoor lifestyle shoot, studio angles. Galleries built by
  `scripts/client/build-product-photos.py` into `data/photos/products`
  (maps: `data/catalog/photo-map.json`, `data/catalog/studio-map.json`).
- Size filter (`?size=4-5Y`) matches in-stock variants (MySQL repo + facets).
- `scripts/import-catalog-mysql.mjs` handles sizes, nested categories, featured.

**SEO / AEO**
- 301s from every old Shopify URL (`next.config.ts`, `data/catalog/old-shopify-handles.json`).
- Per-product SEO titles/descriptions; product FAQ schema answers fabric,
  what's included and sizes; FAQPage on home and size guide.
- `NEXT_PUBLIC_SCHEMA_STORE_TYPE=ClothingStore` adds ClothingStore to the
  OnlineStore schema; dynamic sitemap, robots, llms.txt (hidden in demo mode).

**Payments (Stripe Checkout)**
- `src/lib/payments/stripe.provider.ts`: hosted Stripe Checkout (cards, Apple Pay,
  Google Pay; AED). Return URL `/api/payments/stripe/return` re-reads the session
  from Stripe; webhook `/api/payments/webhook` (Stripe-Signature, 5-min tolerance).
- Env: `DEFAULT_PAYMENT_PROVIDER=stripe`, `NEXT_PUBLIC_PAYMENT_PROVIDER=stripe`,
  `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` (see `.env.example`). Without keys
  in production, checkout fails clearly; demo mode still uses the simulated gateway.

**Hero slider**
- Homepage hero is the engine's auto-swapping `HeroCarousel` (6 s per slide,
  progress dashes, swipe, pauses for keyboard users, still for reduced motion).
- Slides and live copy: `kidsHome.slides` in `src/theme/kids.content.ts`.
  Artwork in `public/brand/hero/{girls,boys,coords}-{desktop,mobile}.webp`
  (desktop 1672x790, empty left side; phone 1024x1365, empty top). Pictures
  show the real products (Cherry Bows, Moon Dreams; Golden Leo, Dino Paradise,
  Rocket Rush; Tropical Bliss, Sahara Sunsets, Starlight Voyage), generated in
  ChatGPT and Higgsfield (GPT Image) from the client's product photos.

**Banners (ChatGPT-generated, no real products shown as-is)**
- Homepage editorial banner: `public/brand/home/banner-wide.webp` (desktop),
  `banner-tall.webp` (phones); `EditorialBanner` in KidsSections.
- Menu feature cards: `public/brand/menu/{girls,boys,unisex}.webp`, wired in
  `FEATURES` (Header). An audience without an image falls back to its category photo.

**Homepage Designer (Admin > Homepage Designer)**
- Visual editor for the hero slides, promise strip, style tiles, girls/boys
  cards, wide banner and the fabric/story photos. Drag the headline, drag the
  photo to frame it, zoom, upload/replace pictures, edit words and links, with
  a live desktop/phone preview. Undo/redo; nothing is live until Publish.
- Stored in `store_settings` key `home_design` (schema + defaults in
  `src/theme/home-design.ts`; defaults are `kids.content.ts`). Publishes are in
  Change History and can be reverted there.

**Abandoned checkouts (Admin > Abandoned Checkouts)**
- Checkout autosaves what the shopper types (name, phone, email, area, bag) to
  `checkout_leads`; placing the order marks it converted. Staff WhatsApp, call
  or email from the admin, set a status and keep notes. The table is created
  on first use (and by `db/migrations/004_checkout_leads.sql`).

**Guest orders and accounts**
- No password is needed to order or to track (`/track-order`, linked from the
  receipt page and the confirmation email). After a guest order the receipt
  page offers "choose a password" to save it to a new account; orders placed in
  that browser attach automatically on sign-up or sign-in. Older guest orders
  are added via an emailed link (Account > My orders), which proves the inbox.

## Set up a fresh environment

1. `npm install`; `.env.local` from `.env.example` with `DB_PROVIDER=mysql`,
   `DATABASE_URL`, `STORAGE_DIR` (outside the app folder), store identity
   (see the values in this doc's header), `NEXT_PUBLIC_SCHEMA_STORE_TYPE=ClothingStore`.
2. `npm run db:migrate:mysql`
3. `npm run catalog:import:mysql -- --csv data/catalog/little-cherries-catalog.csv --images data/photos/products --specs fabric,includes,colour,age`
4. Apply `data/catalog/categories.sql` (phpMyAdmin or mysql CLI).
5. Register an account on the site, then `npm run user:role:mysql -- <email> super_admin`.

## Open items

- Client to confirm: store email (old policies say info@bloomandcherish.ae),
  real stock per size, delivery fees / free-delivery threshold and delivery
  times (Admin > Settings; the defaults currently show "Free delivery"),
  returns/exchange terms, UAE payment gateway (Razorpay can't serve a UAE merchant).
- Policy pages are the engine's generic text; replace with the client's.
- Arabic version (the old site had one) not built.
- Full validation suite (lint, unit, integration, build, Playwright) to run before launch.
