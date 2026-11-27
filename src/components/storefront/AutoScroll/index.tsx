"use client";

import { useEffect } from "react";

/** How long each position rests before the row glides one card on. */
const STEP_MS = 4000;
/** How long a row stays still after the shopper touches it. */
const TOUCH_PAUSE_MS = 8000;

/**
 * Moves every `[data-autoscroll]` row one card at a time on phones and
 * tablets, so sideways rows show there is more in them. A row only moves
 * while it is on screen and actually overflows, wraps to its start at the
 * end, holds still for a while after the shopper touches it, and never moves
 * under reduced motion. Rendered once per page; the rows themselves stay
 * server-rendered markup.
 */
export function AutoScroll() {
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 1023px)");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-autoscroll]"));
    const visible = new Set<HTMLElement>();
    const heldUntil = new Map<HTMLElement, number>();
    const hold = (event: Event) => heldUntil.set(event.currentTarget as HTMLElement, Date.now() + TOUCH_PAUSE_MS);

    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((entry) => {
          const row = entry.target as HTMLElement;
          if (entry.isIntersecting) visible.add(row);
          else visible.delete(row);
        }),
      { threshold: 0.5 }
    );
    rows.forEach((row) => {
      observer.observe(row);
      row.addEventListener("touchstart", hold, { passive: true });
      row.addEventListener("pointerdown", hold);
    });

    const timer = window.setInterval(() => {
      if (!narrow.matches || document.hidden) return;
      for (const row of visible) {
        if ((heldUntil.get(row) ?? 0) > Date.now()) continue;
        const max = row.scrollWidth - row.clientWidth;
        // The first card actually laid out (decorations can be display: none).
        const first = Array.from(row.children).find((child) => (child as HTMLElement).offsetWidth > 0) as HTMLElement | undefined;
        if (max < 8 || !first) continue;
        if (row.scrollLeft >= max - 4) {
          row.scrollTo({ left: 0, behavior: "smooth" });
          continue;
        }
        const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
        row.scrollBy({ left: first.getBoundingClientRect().width + gap, behavior: "smooth" });
      }
    }, STEP_MS);

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      rows.forEach((row) => {
        row.removeEventListener("touchstart", hold);
        row.removeEventListener("pointerdown", hold);
      });
    };
  }, []);

  return null;
}
