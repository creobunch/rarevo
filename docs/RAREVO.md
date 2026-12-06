# Rarevo: build status and handoff

Online showroom for **Rarevo**, a premium furniture showroom in Palakkad, Kerala.
Built on the agency e-commerce engine (Next.js 15 + MySQL/MariaDB), self-hosted
on Hostinger Node.js at rarevo.creobunch.com. Full e-commerce in INR, with two
VIP features: private showroom visits and a members' collection.

## Brand

- Logo: `public/brand/rarevo-logo.svg` (horizontal), `rarevo-logo-stacked*.svg`,
  `rarevo-mark*.svg` (chair mark), traced from the client's PNGs. Favicon and app
  icons in `src/app/icon.svg`, `apple-icon.png`, `favicon.ico`.
- Colour: logo sage `#79915C` (decoration only, 3.4:1 on white); deep sage
  `#4A5E37` carries text and primary buttons; linen `#F7F4EE` page ground.
  Tokens in `src/app/globals.css`, mirrored in `src/theme/theme.config.ts`.
- Type: Cormorant Garamond (headings), Poppins (interface), via `next/font`.

## Storefront

- Homepage `src/app/(storefront)/page.tsx`, sections in
  `src/components/storefront/rarevo/RarevoSections.tsx`, copy in
  `src/theme/rarevo.content.ts`. Editable in Admin > Homepage Designer.
- Header menus are the room categories (Living Room, Bedroom, Dining,
  Workspace, Decor & Lighting) with the showroom services beside them.
- Pages: `/visit` (private visit request), `/members` (members' lounge),
  `/about`, `/care-guide` (replaces the old size guide; `/size-guide` 301s here).

## VIP

- **Private visits**: `/visit` posts an enquiry of type `visit` with the
  preferred date and time. It lands in Admin > Enquiries & Visits and the staff
  inbox. The team confirms by phone or WhatsApp; the site never claims a slot is
  booked.
- **Members' collection**: tag a product `members-only` in Admin > Products.
  Everyone can see it (with a Members badge); only VIP members can buy it. The
  rule is enforced in `CartService.calculateCart` (cart and checkout), and the
  product page shows a members' panel instead of Add to bag.
- **VIP members**: Admin > VIP Members lists customer accounts; "Make VIP"
  sets `users.is_vip`. Customers request membership on `/members` (enquiry type
  `membership`). Admins count as members for testing.
- Schema: `db/migrations/005_vip_and_visits.sql` (and the Supabase mirror).

## Catalogue

- Currently **sample products** (`db/migrations/006_rarevo_sample_catalog.sql`,
  from `data/catalog/rarevo-sample-catalog.csv`): names, prices, dimensions and
  pictures are placeholders. Replace them with the real catalogue in Admin >
  Products or with `npm run catalog:import:mysql`.
- Pictures in `public/samples/products` and `public/brand/{hero,rooms,home}` are
  illustrated placeholders drawn in the brand palette. Replace with showroom
  photography (Admin > Homepage Designer for the homepage).

## Deployment

- Hostinger builds `main` on every push. With `AUTO_MIGRATE=true` the build runs
  pending `db/migrations` first (`npm run prebuild`).
- Key environment: `DB_PROVIDER=mysql`, `DB_*`, `STORAGE_DIR`,
  `NEXT_PUBLIC_DEFAULT_CURRENCY=INR`, `NEXT_PUBLIC_DEFAULT_CURRENCY_SYMBOL=₹`,
  `NEXT_PUBLIC_LOCALE=en-IN`, `NEXT_PUBLIC_STORE_TIMEZONE=Asia/Kolkata`,
  `NEXT_PUBLIC_DEFAULT_COUNTRY=IN`, `NEXT_PUBLIC_PRICE_TRIM_ZERO_DECIMALS=true`.

## Open items (need the client)

- Real products, prices, stock and photography.
- Showroom address, phone, WhatsApp, emails, social profiles (env vars
  `NEXT_PUBLIC_STORE_*`).
- Delivery areas, charges and times (Admin > Shipping & Features; the default
  "Standard Delivery" estimate is a placeholder), GST settings, returns policy and
  the legal pages' text.
- Payments: Razorpay keys (`DEFAULT_PAYMENT_PROVIDER=razorpay`,
  `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`)
  and `APP_MODE=production` when ready to take real orders.
- Email (SMTP mailbox) so visit and membership requests are also emailed.
