"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Check, Crown, Heart, ShoppingBag, Star } from "lucide-react";
import { isMembersOnly } from "@/lib/commerce/members";
import { useCart } from "@/features/cart/CartContext";
import { useWishlist } from "@/features/wishlist/WishlistContext";
import { useStoreFeatures } from "@/features/settings/StoreFeaturesContext";
import { ProductCardVariant } from "@/theme/theme.config";
import { Product } from "@/types/database";
import type { ProductStats } from "@/repositories/interfaces/merchandising.repository.interface";
import { formatPrice, getStoreDisplayName } from "@/lib/config/store.config";
import {
  BADGE_TONE_CLASSES,
  colourSwatches,
  priceBreakdown,
  resolveBadge,
  salesProof,
  sizeOptions,
  stockSignal,
} from "@/lib/commerce/merchandising";
import { effectivePrice } from "@/lib/commerce/selling-rules";
import { toAnalyticsItem } from "@/services/analytics.service";
import { ProductImage, SafeImage } from "../ProductImage";
import { ColourPicker, SizePicker } from "./VariantPicker";

export interface ProductCardProps {
  product: Product;
  variant?: ProductCardVariant;
  /** Real rating and sales figures. Absent means no badges, never fake ones. */
  stats?: ProductStats | null;
  /** Set on the first row of the first grid only, for LCP. */
  priority?: boolean;
}

/**
 * Product card.
 *
 * The default grid card follows the Cedar Cosmetics storefront the client
 * chose as the reference (see the comment on that branch below). The rating
 * chip sits on the image, and size and colour stay selectable in the grid, so
 * "does it come in my size?" is answered without a trip to the product page.
 */
export function ProductCard({
  product,
  variant = "luxury",
  stats = null,
  priority = false,
}: ProductCardProps) {
  const { addItem } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { wishlist: wishlistEnabled } = useStoreFeatures();

  const [isHovered, setIsHovered] = useState(false);
  const [isAdded, setIsAdded] = useState(false);

  const activeVariants = useMemo(
    () => (product.variants || []).filter((entry) => entry.is_active),
    [product.variants]
  );

  // Preselect the variant the merchant marked as default, else the first that
  // is actually purchasable — never an out-of-stock one.
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(() => {
    const preferred =
      activeVariants.find((entry) => entry.is_default && entry.stock > 0) ||
      activeVariants.find((entry) => entry.stock > 0) ||
      activeVariants[0];
    return preferred?.id ?? null;
  });

  const selectedVariant = activeVariants.find((entry) => entry.id === selectedVariantId) || null;

  const sizes = useMemo(() => sizeOptions(activeVariants), [activeVariants]);
  const colours = useMemo(() => colourSwatches(activeVariants), [activeVariants]);

  // Same pricing authority as the product page and the cart, so a scheduled
  // markdown is live everywhere at once or nowhere.
  const effective = effectivePrice(product, selectedVariant);
  const price = effective.price;
  const pricing = priceBreakdown(price, effective.compareAtPrice);

  const badge = resolveBadge(product, stats);
  const scarcity = stockSignal(product);
  const proof = salesProof(stats);
  const soldOut = product.stock_quantity === 0;
  const membersOnly = isMembersOnly(product);

  const isFavorite = isInWishlist(product.id);
  // The selected colour's own photograph wins, so changing colour changes the
  // picture — otherwise a swatch picker is decorative.
  const primaryImage = selectedVariant?.image_url || product.images?.[0]?.url;
  const hoverImage = product.images?.[1]?.url || primaryImage;

  const handleQuickAdd = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    addItem(
      product.id,
      selectedVariant?.id || null,
      1,
      toAnalyticsItem(product, 1, selectedVariant)
    );
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1500);
  };

  const handleToggleWishlist = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    toggleWishlist(product);
  };

  /* --- Minimal ---------------------------------------------------------- */
  if (variant === "minimal") {
    return (
      <div className="group relative flex flex-col">
        <Link
          href={`/products/${product.slug}`}
          className="relative block aspect-[3/4] w-full overflow-hidden rounded-brand bg-brand-subtle"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <ProductImage
            src={isHovered ? hoverImage : primaryImage}
            seed={product.name}
            alt={product.name}
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <div className="mt-2.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-brand-ink">
              <Link href={`/products/${product.slug}`}>{product.brand || product.name}</Link>
            </h3>
            <p className="mt-0.5 truncate text-xs text-brand-muted-ink">{product.name}</p>
          </div>
          <p className="flex-shrink-0 text-sm font-bold text-brand-ink">{formatPrice(price)}</p>
        </div>
      </div>
    );
  }

  /* --- Compact (recently viewed) --------------------------------------- */
  if (variant === "compact") {
    return (
      <div className="flex h-full items-start gap-3 rounded-brand-lg bg-brand-surface p-3 transition-shadow hover:shadow-lift">
        <Link
          href={`/products/${product.slug}`}
          className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-brand-sm bg-brand-surface"
          tabIndex={-1}
          aria-hidden="true"
        >
          <ProductImage
            src={primaryImage}
            seed={product.name}
            alt={product.name}
            sizes="64px"
            compact
            className="object-cover"
          />
        </Link>
        <div className="min-w-0 flex-1">
          <h4 className="line-clamp-2 text-[13px] leading-snug text-brand-ink">
            <Link href={`/products/${product.slug}`} className="hover:text-brand-primary">
              {product.name}
            </Link>
          </h4>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
            {pricing.hasDiscount && (
              <span className="text-[11px] text-brand-faint-ink line-through">
                {formatPrice(pricing.compareAtPrice!)}
              </span>
            )}
            <span className="text-[13px] font-semibold text-brand-ink">{formatPrice(price)}</span>
          </div>
        </div>
      </div>
    );
  }

  /* --- Default grid card ------------------------------------------------ */
  // Cedar layout: a soft white tile, square photograph, one pill badge
  // top-left, the wishlist heart top-right, the name, the brand in
  // grey, then price and an always-visible add-to-cart pill. The button sits in
  // the card body rather than on a hover overlay, so it works on touch too.
  return (
    <div
      className="group relative flex h-full flex-col overflow-hidden rounded-brand-lg bg-brand-surface transition-shadow duration-300 hover:shadow-lift"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="relative isolate aspect-[4/5] w-full overflow-hidden bg-gradient-to-br from-brand-tint via-brand-surface to-brand-50">
        {/* Bokeh: soft out-of-focus lights in the brand tints behind the packshot. */}
        <span aria-hidden="true" className="absolute left-[6%] top-[8%] h-[34%] w-[34%] rounded-full bg-brand-200/50 blur-2xl" />
        <span aria-hidden="true" className="absolute right-[6%] top-[16%] h-[24%] w-[24%] rounded-full bg-brand-coral/30 blur-xl" />
        <span aria-hidden="true" className="absolute bottom-[14%] left-[18%] h-[18%] w-[18%] rounded-full bg-white/90 blur-lg" />
        {/* Floor shadow in the product's own colour: the packshot itself, squashed
            flat and blurred, its white background multiplied away. Packshots
            are staged with the product's base at 87% of the frame, so the
            shadow stays below that line and never tints the product itself. */}
        {primaryImage && (
          <span aria-hidden="true" className="absolute inset-x-[24%] bottom-[3%] h-[8%] opacity-50 mix-blend-multiply blur-md saturate-150">
            <SafeImage src={primaryImage} alt="" sizes="96px" className="object-fill" />
          </span>
        )}
        <Link
          href={`/products/${product.slug}`}
          className="relative block h-full w-full mix-blend-multiply"
          tabIndex={-1}
          aria-hidden="true"
        >
          <ProductImage
            src={isHovered ? hoverImage : primaryImage}
            seed={product.name}
            alt={product.name}
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        </Link>

        {/* One badge, top-left: sold out, else the merchandising badge. The
            markdown sits by the price instead, so a store-wide sale doesn't
            put a tag on every photograph. */}
        <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-1.5">
          {soldOut ? (
            <span className="rounded-full bg-brand-surface px-3 py-1 text-2xs font-semibold uppercase tracking-wider text-brand-ink shadow-subtle">
              Sold out
            </span>
          ) : membersOnly ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-secondary px-2.5 py-1 text-2xs font-medium uppercase tracking-wider text-brand-ivory">
              <Crown className="h-3 w-3" aria-hidden="true" /> Members
            </span>
          ) : (
            badge && (
              <span
                className={`rounded-brand-sm px-2 py-1 text-2xs font-bold uppercase tracking-wider ${BADGE_TONE_CLASSES[badge.tone]}`}
              >
                {badge.label}
              </span>
            )
          )}
        </div>

        {stats && stats.review_count > 0 && (
          <span className="rating-chip absolute bottom-3 left-3 z-10">
            {stats.average_rating.toFixed(1)}
            <Star className="h-3 w-3 fill-brand-rating text-brand-rating" aria-hidden="true" />
            <span className="font-normal text-brand-faint-ink">
              | {stats.review_count > 999 ? `${(stats.review_count / 1000).toFixed(1)}k` : stats.review_count}
            </span>
          </span>
        )}

        {wishlistEnabled && (
          <button
            onClick={handleToggleWishlist}
            className="absolute right-2 top-2 z-10 flex h-9 w-9 items-center justify-center rounded-full text-brand-ink transition-colors hover:text-brand-primary"
            aria-label={
              isFavorite
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            aria-pressed={isFavorite}
          >
            <Heart
              className={`h-5 w-5 ${isFavorite ? "fill-brand-primary text-brand-primary" : ""}`}
              strokeWidth={1.5}
            />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        {/* Two lines reserved so sizes and prices line up across a row. */}
        <h3 className="line-clamp-2 min-h-[2.5em] font-heading text-[17px] font-medium leading-tight text-brand-ink sm:text-lg">
          <Link href={`/products/${product.slug}`} className="transition-colors hover:text-brand-primary">
            {product.name}
          </Link>
        </h3>
        {/* A single-brand store repeats its own name on every card; skip it. */}
        {product.brand && product.brand !== getStoreDisplayName() && (
          <p className="mt-1.5 truncate text-xs text-brand-muted-ink sm:text-[13px]">{product.brand}</p>
        )}

        {colours.length > 1 && (
          <div className="mt-2">
            <ColourPicker
              swatches={colours}
              selectedVariantId={selectedVariantId}
              onSelect={setSelectedVariantId}
            />
          </div>
        )}

        {sizes.length > 0 && (
          <div className="mt-2">
            <SizePicker
              sizes={sizes}
              selectedVariantId={selectedVariantId}
              onSelect={setSelectedVariantId}
            />
          </div>
        )}

        {/* Scarcity outranks social proof: it is the more actionable of the
            two, and showing both makes the card shout. */}
        {scarcity ? (
          <p className="mt-1.5 truncate text-[11px] font-semibold text-brand-urgent">{scarcity.message}</p>
        ) : proof ? (
          <p className="mt-1.5 truncate text-[11px] font-medium text-brand-muted-ink">{proof}</p>
        ) : null}

        {/* Now, was, then the saving - the marketplace order. */}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-3">
          <span className="text-sm font-semibold text-brand-ink sm:text-[15px]">{formatPrice(price)}</span>
          {pricing.hasDiscount && (
            <>
              <span className="text-xs text-brand-faint-ink line-through sm:text-[13px]">
                {formatPrice(pricing.compareAtPrice!)}
              </span>
              <span className="text-xs font-semibold text-brand-discount sm:text-[13px]">
                {pricing.discountPercent}% off
              </span>
            </>
          )}
        </div>

        {membersOnly ? (
          <Link
            href={`/products/${product.slug}`}
            className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-brand-secondary px-2 text-[12px] font-medium text-brand-ink transition-colors hover:bg-brand-secondary hover:text-brand-ivory sm:h-10 sm:px-3 sm:text-[13px]"
          >
            <Crown className="h-4 w-4 shrink-0" aria-hidden="true" /> Members&apos; collection
          </Link>
        ) : (
        <button
          onClick={handleQuickAdd}
          disabled={soldOut}
          className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-brand-secondary px-2 text-[12px] font-medium text-brand-ivory transition-colors hover:bg-brand-primary-hover disabled:bg-brand-muted disabled:text-brand-faint-ink sm:h-10 sm:px-3 sm:text-[13px]"
        >
          {isAdded ? (
            <>
              <Check className="h-4 w-4 shrink-0" /> Added
            </>
          ) : soldOut ? (
            "Sold out"
          ) : (
            <>
              <ShoppingBag className="h-4 w-4 shrink-0" /> Add to cart
            </>
          )}
        </button>
        )}
      </div>
    </div>
  );
}
