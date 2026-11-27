import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Product } from "@/types/database";
import { defaultThemeConfig } from "@/theme/theme.config";
import { formatPrice } from "@/lib/config/store.config";
import { priceBreakdown } from "@/lib/commerce/merchandising";
import { effectivePrice } from "@/lib/commerce/selling-rules";
import { SafeImage } from "../ProductImage";
import { BrandMark } from "../BrandMark";
import { Glare, Sparkles } from "./Sparkles";

/*
 * Marketplace-style bands after the large beauty storefronts: a dark "luxe"
 * band of arch-framed products.
 * Every percentage and price is the catalog's own.
 */

const photo = (product: Product) => product.images?.[0]?.url;

function Heading({ id, eyebrow, title, light = false }: { id: string; eyebrow?: string; title: string; light?: boolean }) {
  return (
    <div className="mb-4 text-center sm:mb-6">
      {eyebrow && (
        <p className={`text-[11px] font-medium uppercase tracking-[0.22em] sm:text-xs ${light ? "text-brand-coral" : "text-brand-primary"}`}>{eyebrow}</p>
      )}
      <h2 id={id} className={`mt-1 text-2xl font-semibold sm:text-[32px] ${light ? "text-white" : "text-brand-ink"}`}>
        {title}
      </h2>
    </div>
  );
}

/**
 * The luxe edit: the catalog's highest-priced pieces on a deep wine band,
 * each framed in an arch, with its live price. Slides sideways on phones.
 */
export function LuxeEdit({
  content,
  products,
}: {
  content: {
    eyebrow?: string;
    title: string;
    subtitle?: string;
    href: string;
    ctaText: string;
    /** Styled photographs by product slug; a product without one shows its packshot. */
    photos?: Record<string, { src: string; alt: string }>;
  };
  products: Product[];
}) {
  if (products.length < 4) return null;
  const logos = defaultThemeConfig.brandLogos;
  return (
    <section className="py-4 sm:py-6" aria-labelledby="luxe-edit">
      <div className="bg-wine relative isolate overflow-hidden rounded-brand-lg px-4 py-8 sm:px-8 sm:py-10">
        <span aria-hidden="true" className="absolute -left-24 -top-24 -z-10 h-72 w-72 rounded-full border border-white/10" />
        <span aria-hidden="true" className="absolute -bottom-32 -right-16 -z-10 h-96 w-96 rounded-full bg-white/5" />
        <Sparkles
          className="text-brand-coral"
          points={[
            { left: "6%", top: "14%", size: 14 },
            { left: "92%", top: "10%", size: 18 },
            { left: "88%", top: "86%", size: 10 },
          ]}
        />
        <Heading id="luxe-edit" eyebrow={content.eyebrow} title={content.title} light />
        {content.subtitle && <p className="-mt-2 mb-6 text-center text-sm text-white/75 sm:text-[15px]">{content.subtitle}</p>}
        <ul data-autoscroll className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {products.map((product) => {
            const effective = effectivePrice(product);
            const pricing = priceBreakdown(effective.price, effective.compareAtPrice);
            const styled = content.photos?.[product.slug];
            const image = styled?.src ?? photo(product);
            return (
              <li key={product.id} className="w-[58%] flex-shrink-0 snap-start sm:w-auto">
                <Link href={`/products/${product.slug}`} className="group flex h-full flex-col items-center text-center">
                  <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-t-full bg-gradient-to-b from-brand-ivory to-brand-tint ring-1 ring-white/20">
                    <span aria-hidden="true" className="absolute inset-2 z-10 rounded-t-full border border-white/40" />
                    {image && (
                      <SafeImage
                        src={image}
                        alt={styled?.alt ?? product.name}
                        quality={90}
                        sizes="(max-width: 640px) 60vw, 240px"
                        className={`transition-transform duration-700 ease-out group-hover:scale-105 ${
                          styled ? "object-cover" : "object-contain p-[14%] pt-[22%] mix-blend-multiply"
                        }`}
                      />
                    )}
                  </span>
                  {/* Logos sit on a white chip: many logo files are dark marks on a white box. */}
                  {product.brand && (
                    <span className="mt-3 flex h-8 w-28 items-center justify-center rounded-full bg-white px-3 py-1.5 shadow-subtle">
                      <BrandMark name={product.brand} logo={logos[product.brand]} className="mix-blend-multiply" />
                    </span>
                  )}
                  <span className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-white">{product.name}</span>
                  <span className="mt-1 flex items-baseline gap-2 text-sm">
                    <span className="font-semibold text-brand-coral">{formatPrice(pricing.price)}</span>
                    {pricing.hasDiscount && <span className="text-xs text-white/55 line-through">{formatPrice(pricing.compareAtPrice!)}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="mt-7 text-center">
          <Link href={content.href} className="relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-white px-6 py-3 text-sm font-medium text-brand-primary-hover">
            {content.ctaText} <ArrowRight className="h-4 w-4" />
            <Glare delay={0.8} />
          </Link>
        </div>
      </div>
    </section>
  );
}
