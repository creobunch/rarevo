import React from "react";
import { withPublicProduct } from "@/lib/catalog/public-product";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { RecommendationService } from "@/services/recommendation.service";
import type { Product } from "@/types/database";
import { Carousel } from "./Carousel";

export interface ProductRailProps {
  title: string;
  subtitle?: string;
  products: Product[];
  /** Optional "see all" destination. */
  href?: string;
  hrefLabel?: string;
  /**
   * Horizontal scroller (default) or a wrapping grid. A scroller keeps a
   * recommendation strip from pushing the rest of the page below the fold.
   */
  layout?: "scroll" | "grid";
  /** Scroller only: step one card on every 3 seconds. */
  autoPlay?: boolean;
  className?: string;
}

/**
 * A titled strip of products.
 *
 * Server component: it fetches the social-proof aggregates itself in one round
 * trip, so every caller gets ratings and sales counts without each page having
 * to remember to ask for them.
 */
export async function ProductRail({
  title,
  subtitle,
  products,
  href,
  hrefLabel = "More products",
  layout = "scroll",
  autoPlay = false,
  className = "",
}: ProductRailProps) {
  if (!products || products.length === 0) return null;

  const withStats = withPublicProduct(await RecommendationService.withStats(products));

  return (
    <section className={`py-8 sm:py-12 ${className}`} aria-label={title}>
      <div className="mb-5 flex items-center justify-between gap-4 sm:mb-7">
        <div className="min-w-0">
          <h2 className="section-title">{title}</h2>
          {subtitle && <p className="mt-2 text-[13px] text-brand-muted-ink sm:text-[15px]">{subtitle}</p>}
        </div>
        {href && (
          <Link href={href} className="btn-pill-dark flex-shrink-0 px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm">
            {hrefLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>

      {layout === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
          {withStats.map(({ product, stats }) => (
            <ProductCard key={product.id} product={product} stats={stats} />
          ))}
        </div>
      ) : (
        // A snapping carousel at every width, as on Cedar. On phones it bleeds
        // to the screen edge, the cue that it scrolls; arrows, mouse drag and
        // an optional one-card-at-a-time autoplay come from Carousel.
        <Carousel label={title} autoPlay={autoPlay}>
          {withStats.map(({ product, stats }) => (
            <li
              key={product.id}
              className="w-[46%] flex-shrink-0 snap-start sm:w-[31%] md:w-[23%] xl:w-[calc((100%-80px)/5)]"
            >
              <ProductCard product={product} stats={stats} />
            </li>
          ))}
        </Carousel>
      )}
    </section>
  );
}
