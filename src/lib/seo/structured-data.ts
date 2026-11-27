/**
 * schema.org JSON-LD builders.
 *
 * Structured data is what turns a plain blue link into a rich result: star
 * ratings, price, stock status and breadcrumbs in the search listing. Google
 * treats fabricated markup as a policy violation, so every builder here emits
 * only fields it can back with real data — an absent rating produces no
 * `aggregateRating` key rather than a zero.
 */

import { getStoreDisplayName } from "@/lib/config/store.config";
import {
  absoluteUrl,
  getLogoUrl,
  getStoreContact,
  getStoreDescription,
} from "@/lib/seo/site";
import type { Product, Review } from "@/types/database";
import { fragranceOf } from "@/lib/catalog/fragrance";

/** Drop undefined/empty members so the emitted JSON stays clean. */
function compact<T extends Record<string, any>>(input: T): T {
  const output: Record<string, any> = {};
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value) && value.length === 0) continue;
    output[key] = value;
  }
  return output as T;
}

export function organizationJsonLd() {
  const contact = getStoreContact();
  const hasAddress = Boolean(contact.addressLocality && contact.addressCountry);

  return compact({
    "@context": "https://schema.org",
    // A store with a physical base can describe itself more precisely,
    // e.g. NEXT_PUBLIC_SCHEMA_STORE_TYPE=ClothingStore.
    "@type": process.env.NEXT_PUBLIC_SCHEMA_STORE_TYPE
      ? [process.env.NEXT_PUBLIC_SCHEMA_STORE_TYPE, "OnlineStore"]
      : "OnlineStore",
    "@id": `${absoluteUrl("/")}#organization`,
    areaServed: contact.addressCountry ? { "@type": "Country", name: contact.addressCountry } : undefined,
    name: getStoreDisplayName(),
    url: absoluteUrl("/"),
    logo: getLogoUrl(),
    description: getStoreDescription(),
    email: contact.email,
    telephone: contact.phone,
    sameAs: contact.socialProfiles,
    address: hasAddress
      ? compact({
          "@type": "PostalAddress",
          streetAddress: contact.streetAddress,
          addressLocality: contact.addressLocality,
          addressRegion: contact.addressRegion,
          postalCode: contact.postalCode,
          addressCountry: contact.addressCountry,
        })
      : undefined,
    contactPoint: contact.email || contact.phone
      ? [
          compact({
            "@type": "ContactPoint",
            contactType: "customer support",
            email: contact.email,
            telephone: contact.phone,
            availableLanguage: process.env.NEXT_PUBLIC_HTML_LANG || "en",
          }),
          ...(contact.salesEmail && contact.salesEmail !== contact.email
            ? [{ "@type": "ContactPoint", contactType: "sales", email: contact.salesEmail }]
            : []),
        ]
      : undefined,
  });
}

/**
 * WebSite markup including the sitelinks search box, which lets Google surface
 * a search field for the store directly in the results page.
 */
export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${absoluteUrl("/")}#website`,
    name: getStoreDisplayName(),
    url: absoluteUrl("/"),
    publisher: { "@id": `${absoluteUrl("/")}#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${absoluteUrl("/products")}?search={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface BreadcrumbEntry {
  name: string;
  /** Site-relative path, e.g. "/products". */
  path: string;
}

export function breadcrumbJsonLd(entries: BreadcrumbEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: entries.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      item: absoluteUrl(entry.path),
    })),
  };
}

export interface ProductJsonLdOptions {
  product: Product;
  /** Approved reviews only — pending ones must never inflate the rating. */
  reviews?: Review[];
  averageRating?: number | null;
  reviewCount?: number;
}

export function productJsonLd({
  product,
  reviews = [],
  averageRating,
  reviewCount = 0,
}: ProductJsonLdOptions) {
  const url = absoluteUrl(`/products/${product.slug}`);
  const images = (product.images || [])
    .map((image) => image.url)
    .filter(Boolean)
    .map((src) => (src.startsWith("http") ? src : absoluteUrl(src)));

  const inStock = product.stock_quantity > 0 && product.status === "active";

  // Offer validity: a stale `priceValidUntil` makes Google drop the price from
  // the rich result, so it is projected a year out rather than hard-coded.
  const priceValidUntil = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const hasRating = typeof averageRating === "number" && reviewCount > 0;

  return compact({
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    url,
    image: images,
    description:
      product.seo_description || product.short_description || product.description || undefined,
    sku: product.sku,
    mpn: product.sku,
    gtin: product.barcode || undefined,
    brand: {
      "@type": "Brand",
      name: product.brand || getStoreDisplayName(),
    },
    category: product.category?.name,
    // Facts an answer engine can quote: concentration, size, scent family
    // and the note pyramid, straight from the catalog.
    additionalProperty: productProperties(product),
    offers: compact({
      "@type": "Offer",
      url,
      priceCurrency: product.currency || "AED",
      price: Number(product.price).toFixed(2),
      priceValidUntil,
      itemCondition: "https://schema.org/NewCondition",
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: { "@id": `${absoluteUrl("/")}#organization` },
    }),
    aggregateRating: hasRating
      ? {
          "@type": "AggregateRating",
          ratingValue: Number(averageRating).toFixed(1),
          reviewCount,
          bestRating: 5,
          worstRating: 1,
        }
      : undefined,
    review: reviews.slice(0, 5).map((review) =>
      compact({
        "@type": "Review",
        author: { "@type": "Person", name: review.customer_name },
        datePublished: review.created_at?.slice(0, 10),
        name: review.title || undefined,
        reviewBody: review.comment,
        reviewRating: {
          "@type": "Rating",
          ratingValue: review.rating,
          bestRating: 5,
          worstRating: 1,
        },
      })
    ),
  });
}

function productProperties(product: Product) {
  const scent = fragranceOf(product);
  const specs = Object.entries(product.metadata?.specifications || {}).filter(
    ([, value]) => typeof value === "string" && value.trim()
  ) as [string, string][];
  const rows: [string, string | undefined][] = [
    ...specs,
    ["Fragrance family", scent.families?.join(", ")],
    ["Main accords", scent.accords?.slice(0, 6).join(", ")],
    ["Top notes", scent.top?.join(", ")],
    ["Heart notes", scent.middle?.join(", ")],
    ["Base notes", scent.base?.join(", ")],
  ];
  const list = rows
    .filter(([, value]) => value)
    .map(([name, value]) => ({ "@type": "PropertyValue", name, value }));
  return list.length ? list : undefined;
}

/**
 * Questions shoppers ask about a perfume, answered only from catalog data.
 * A question with no data behind it is left out rather than guessed at.
 */
export function productFaq(product: Product): FaqEntry[] {
  const scent = fragranceOf(product);
  const specs = (product.metadata?.specifications || {}) as Record<string, string>;
  const faq: FaqEntry[] = [];
  const notes = [
    scent.top?.length ? `It opens with ${scent.top.slice(0, 4).join(", ")}` : "",
    scent.middle?.length ? `the heart is ${scent.middle.slice(0, 4).join(", ")}` : "",
    scent.base?.length ? `and it dries down to ${scent.base.slice(0, 4).join(", ")}` : "",
  ].filter(Boolean);
  if (notes.length) {
    const family = scent.families?.length ? `${product.name} is ${scent.families.join(" and ").toLowerCase()} in character. ` : "";
    faq.push({ question: `What does ${product.name} smell like?`, answer: `${family}${notes.join(", ")}.` });
  }
  const gender = (specs.Gender || product.category?.name || "").toLowerCase();
  if (["men", "women", "unisex", "male", "female"].includes(gender)) {
    const who = gender === "unisex" ? "a unisex fragrance, worn by men and women" : `made for ${gender.startsWith("m") ? "men" : "women"}`;
    faq.push({ question: `Is ${product.name} for men or women?`, answer: `${product.name} is ${who}.` });
  }
  if (specs.Concentration || specs.Size) {
    faq.push({
      question: `What size and concentration is ${product.name}?`,
      answer: [specs.Size && `${specs.Size} bottle`, specs.Concentration].filter(Boolean).join(", ") + ".",
    });
  }

  // Apparel: fabric, what the set includes, and the sizes it is made in.
  if (specs.Fabric) {
    faq.push({ question: `What is ${product.name} made of?`, answer: `${product.name} is made from ${specs.Fabric.toLowerCase()}.` });
  }
  if (specs.Includes) {
    faq.push({ question: `What is included in ${product.name}?`, answer: `${specs.Includes}.` });
  }
  const sizes = [
    ...new Set(
      (product.variants ?? [])
        .filter((variant) => variant.is_active)
        .map((variant) => (variant.attributes as Record<string, string> | undefined)?.Size)
        .filter((size): size is string => Boolean(size))
    ),
  ];
  if (sizes.length) {
    faq.push({
      question: `What sizes does ${product.name} come in?`,
      answer: `${product.name} comes in ${sizes.join(", ")}${specs.Age ? `, for ages ${specs.Age}` : ""}.`,
    });
  }
  return faq;
}

/** Category / listing pages: an ItemList tells Google what the page enumerates. */
export function itemListJsonLd(products: Product[], listName: string) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    numberOfItems: products.length,
    itemListElement: products.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(`/products/${product.slug}`),
      name: product.name,
    })),
  };
}

export interface FaqEntry {
  question: string;
  answer: string;
}

export function faqJsonLd(entries: FaqEntry[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      name: entry.question,
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
    })),
  };
}
