# 🏛️ Architectural Specification: Aura Luxury E-Commerce Engine

## 1. Core Architectural Principle: Core vs Theme Decoupling

The primary architectural goal of this platform is to serve as an **agency-owned starter platform** that can be cloned and deployed across 3–5+ distinct commercial clients with minimal engineering overhead.

To achieve this, the entire codebase strictly divides into two non-overlapping tiers:

```mermaid
graph TD
    subgraph PRESENTATION / THEME LAYER
        ThemeConfig["theme.config.ts / DB Store Settings"]
        CSSVars["CSS Custom Properties (:root)"]
        UI_Components["ProductCard Variants, Header, Footer"]
        Sections["Dynamic Homepage Section Renderer"]
    end

    subgraph COMMERCE CORE LAYER
        ProductService["Product & Catalog Service"]
        CartService["Cart Calculation & Stock Validator"]
        CouponService["Coupon Engine & Discount Math"]
        OrderService["Order Lifecycle & Snapshots"]
        InventoryService["Atomic Inventory & Transactions"]
        TaxService["TaxService (Inclusive/Exclusive)"]
        ShippingService["ShippingService (Zone-based)"]
    end

    subgraph PLUGGABLE PROVIDER ADAPTERS
        PaymentProvider["PaymentProvider Interface (Razorpay, Mock)"]
        AuthProvider["AuthProvider (MySQL sessions, Supabase Auth)"]
        StorageService["StorageProvider (Local disk, Supabase Storage)"]
        EmailService["EmailProvider (SMTP, Resend, Console)"]
    end

    subgraph DATABASE REPOSITORY & PERSISTENCE
        Repo["Repository interfaces: MySQL / MariaDB or PostgreSQL / Supabase"]
    end

    PRESENTATION --> COMMERCE
    COMMERCE --> PLUGGABLE
    COMMERCE --> DATABASE
```

### A. The Commerce Core
Contains business-critical domain logic that **never changes** between clients:
- Catalog queries, category hierarchies, dynamic variant lookups
- Anti-tampering cart recalculation and stock validation
- Order creation with immutable snapshots of pricing, SKU, and attributes
- Payment gateway orchestration, HMAC signature verification, and webhook handlers
- Atomic stock decrements and inventory transaction logs
- Coupon validation (min spend, usage limits, discount caps)
- Inclusive/exclusive tax math and zone-based shipping rules

### B. The Presentation / Theme Layer
Contains visual, branding, and layout properties that are **easily replaced** for each client:
- Brand colors, typography pairing, border radiuses, and shadow scales
- Product Card visual variants (`luxury`, `minimal`, `classic`, `modern`, `compact`, `image-focused`)
- Dynamic homepage section order and banner copy
- Store policies, contact information, currency, and country

---

## 2. Pluggable Adapter Pattern

All third-party integrations utilize clean interfaces so that switching infrastructure requires zero modifications to commerce logic:

### PaymentProvider Interface
```typescript
export interface PaymentProvider {
  readonly name: string;
  createPayment(params: CreatePaymentParams): Promise<PaymentInitResult>;
  verifyPayment(params: VerifyPaymentParams): Promise<PaymentVerificationResult>;
  refundPayment(params: RefundPaymentParams): Promise<PaymentRefundResult>;
  handleWebhook(rawBody: string, signature: string): Promise<WebhookResult>;
}
```

### Infrastructure selection
Environment variables pick each implementation; commerce services never import one directly.

| Concern | Variable | Implementations |
|---|---|---|
| Data (repositories) | `DB_PROVIDER` | `src/repositories/mysql/`, `src/repositories/supabase/` |
| Accounts | `DB_PROVIDER` | `src/lib/auth/mysql-auth.provider.ts`, `supabase-auth.provider.ts` |
| Uploads | `STORAGE_PROVIDER` (defaults from `DB_PROVIDER`) | `src/lib/storage/local-storage.provider.ts`, `supabase-storage.provider.ts` |
| Email | `EMAIL_PROVIDER` | `src/lib/email/smtp.provider.ts`, `resend.provider.ts`, `mock.provider.ts` |
| Shopping assistant (optional) | `ASSISTANT_PROVIDER` | `src/lib/assistant/anthropic.provider.ts`; unset means no chat widget |

Browser pages never call an auth SDK: sign-in, registration and password
flows post JSON to `/api/auth/*`, which call the configured `AuthProvider`.

---

## 3. Data Flow & Zero-Trust Model

1. **Client interaction**: The customer interacts with the storefront UI.
2. **Server Actions & API Routes**: Next.js App Router route handlers (`/api/checkout`, `/api/cart`) receive requests.
3. **Price & Stock Overwrite**: The server ignores any client-supplied prices, taxes, or shipping costs and queries the database for the active price and stock.
4. **Order Placement**: Inventory is atomically reserved in a database transaction.
5. **Gateway Verification**: The payment signature is verified using cryptographic HMAC-SHA256 before marking the order as `paid`.

---

## 4. Catalog filters

Filter state lives in the URL, parsed by `src/lib/catalog/filters.ts`. Category,
brand and price are lists written as repeated parameters
(`/products?brand=Lattafa&brand=Armaf&price=-100&price=180-`). Choices within
one facet widen the results (any of the brands); facets combine to narrow them
(those brands, in those price bands). A price band is keyed `min-max` with
either bound optional. "All products" is the absence of a category choice, so
it is never on at the same time as a category. The older single-value forms
(`?brand=X`, `?minPrice=&maxPrice=`) still parse.

A category page (`/categories/<slug>`) keeps its own URL while its category is
the only one chosen; choosing more moves the shopper to `/products`, which takes
a category list. Both product repositories accept `categorySlugs`, `brands` and
`priceRanges` in `ProductFilterParams`. A category, by `categorySlug` or in
`categorySlugs`, includes the products of every category beneath it, at any
depth, so a department page such as `/categories/cosmetics` lists everything
filed under Skincare, its subcategories, Hair Care and the rest. Repositories
return categories as a tree of any depth; `flattenCategoryTree` in
`src/lib/catalog/categories.ts` turns it into one list (with each category's
depth) for the admin selects, the importer, the sitemap and the catalog filter,
which shows the top two levels.

`concern` filters by product tag: a product carrying any chosen tag matches.
Which tags are offered, and in what order, comes from the theme
(`catalog.concerns` in `src/theme/theme.config.ts`); a listed tag no product on
the page carries is hidden, as is the whole filter for a catalog without them.

Fragrance facets read product metadata: `family` matches
`metadata.fragrance.families` (any of), `type` matches
`metadata.specifications.Concentration` and `size` matches
`metadata.specifications.Size`. Facet values are derived from the live
catalog (`catalogFacets`), so a store without that metadata simply shows no
such filter. Price is a two-handle slider from zero to the highest price
rounded up (`priceCeiling`), written as one `price=min-max` key. Sorts:
featured, best selling (units sold), newest, price, name A-Z and Z-A.

A single `family` and nothing else is an indexable landing page
(`/products?family=Woody`, own title and canonical, listed in the sitemap).

---

## 5. Recommendations

`RecommendationService` (`src/services/recommendation.service.ts`):

- **Similar products** (12 on the product page): curated relations, then the
  catalog ranked by scent similarity (`src/lib/catalog/fragrance.ts`: shared
  families, accords, notes), with category and price as tie-breakers.
- **Frequently bought together**: curated bundles, then real co-purchases;
  with no order history, contrasting-scent companions for the same wearer.
  The product page excludes the similar row, so the two never repeat.
- **Best sellers**: all-time units sold, then featured products, then a
  round-robin across brands. **Popular**: the last 30 days, never repeating
  the best sellers.

---

## 6. Enquiries

The contact form, "enquire about this product" on a sold-out item, "request a
perfume" (`/request-a-product`) and the wholesale page (`/wholesale`) all post
to `/api/enquiries` (rate-limited). `LeadCaptureService.submitEnquiry` saves the
row in `enquiries` (migration `003_enquiries.sql`) first, then emails staff:
wholesale, stock and product requests to `NEXT_PUBLIC_SALES_EMAIL`, contact
messages to `NEXT_PUBLIC_STORE_EMAIL`. A failed email never loses the
enquiry. Staff work them in Admin → Enquiries.

---

## 7. Shopping assistant

Optional chat (`ShoppingAssistant` component, `/api/assistant`). The service
(`src/services/assistant.service.ts`) builds the system prompt from store
configuration and gives the model three read-only tools: `search_products`,
`get_product`, `similar_products`. It cannot see orders, carts or payments.
Only visible text crosses the browser boundary; requests are validated and
rate-limited. Configure with `ASSISTANT_PROVIDER=anthropic`,
`ANTHROPIC_API_KEY` and optionally `ASSISTANT_MODEL`.
