"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/lib/config/store.config";

export interface PriceSliderProps {
  /** Top of the scale: the highest price, rounded up. */
  ceiling: number;
  /** The range currently applied, if any. */
  min?: number;
  max?: number;
  /** The listing URL with every filter but price, page reset. */
  baseHref: string;
}

/**
 * A two-handle price range from zero to just above the dearest product.
 *
 * Applies on release, not on every pixel of drag, so the catalog reloads
 * once per choice. The range is written as the same `price=min-max` key the
 * price bands used, so older "under 100" links keep working.
 */
export function PriceSlider({ ceiling, min, max, baseHref }: PriceSliderProps) {
  const router = useRouter();
  const step = ceiling <= 200 ? 5 : ceiling <= 2000 ? 10 : 50;
  const [low, setLow] = useState(min ?? 0);
  const [high, setHigh] = useState(Math.min(max ?? ceiling, ceiling));

  useEffect(() => {
    setLow(min ?? 0);
    setHigh(Math.min(max ?? ceiling, ceiling));
  }, [min, max, ceiling]);

  const apply = (nextLow = low, nextHigh = high) => {
    const atStart = nextLow <= 0;
    const atEnd = nextHigh >= ceiling;
    const separator = baseHref.includes("?") ? "&" : "?";
    const key = `${atStart ? "" : nextLow}-${atEnd ? "" : nextHigh}`;
    router.push(atStart && atEnd ? baseHref : `${baseHref}${separator}price=${encodeURIComponent(key)}`, { scroll: false });
  };

  const left = (low / ceiling) * 100;
  const right = 100 - (high / ceiling) * 100;
  const thumb =
    "pointer-events-none absolute inset-x-0 top-1/2 h-0 w-full -translate-y-1/2 appearance-none bg-transparent " +
    "[&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 " +
    "[&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full " +
    "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-brand-primary [&::-webkit-slider-thumb]:bg-white " +
    "[&::-webkit-slider-thumb]:shadow [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-5 " +
    "[&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:cursor-grab [&::-moz-range-thumb]:rounded-full " +
    "[&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-brand-primary [&::-moz-range-thumb]:bg-white " +
    "focus-visible:outline-none [&:focus-visible::-webkit-slider-thumb]:ring-2 [&:focus-visible::-webkit-slider-thumb]:ring-brand-primary/40";

  return (
    <div className="pb-1 pt-2">
      <div className="relative h-6">
        <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand-border" />
        <div
          className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-brand-primary"
          style={{ left: `${left}%`, right: `${right}%` }}
        />
        <input
          type="range"
          aria-label="Minimum price"
          min={0}
          max={ceiling}
          step={step}
          value={low}
          onChange={(e) => setLow(Math.min(Number(e.target.value), high - step))}
          onPointerUp={() => apply()}
          onKeyUp={(e) => e.key.startsWith("Arrow") && apply()}
          className={thumb}
        />
        <input
          type="range"
          aria-label="Maximum price"
          min={0}
          max={ceiling}
          step={step}
          value={high}
          onChange={(e) => setHigh(Math.max(Number(e.target.value), low + step))}
          onPointerUp={() => apply()}
          onKeyUp={(e) => e.key.startsWith("Arrow") && apply()}
          className={thumb}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-xs font-medium text-brand-ink">
        <span>{formatPrice(low)}</span>
        <span>{formatPrice(high)}</span>
      </div>
    </div>
  );
}
