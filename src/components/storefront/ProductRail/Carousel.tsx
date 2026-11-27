"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CarouselProps {
  label: string;
  children: React.ReactNode;
  /** Step one card forward every `interval` ms, pausing between steps. */
  autoPlay?: boolean;
  interval?: number;
}

/**
 * A horizontal product strip that moves one card at a time.
 *
 * Not a continuous marquee: it rests on each position for `interval` ms, then
 * glides one card on, and wraps to the start at the end. It stops while the
 * pointer is over it, while it has keyboard focus, while it is off screen,
 * once the shopper takes control, and entirely under reduced motion.
 *
 * Shoppers can drive it with the arrows at both ends, by swiping on touch
 * screens (native scrolling), or by dragging with a mouse.
 */
export function Carousel({ label, children, autoPlay = false, interval = 2000 }: CarouselProps) {
  const track = useRef<HTMLUListElement>(null);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);

  const step = useCallback(() => {
    const el = track.current;
    const first = el?.querySelector("li");
    if (!el || !first) return 0;
    const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
    return first.getBoundingClientRect().width + gap;
  }, []);

  const go = useCallback(
    (direction: 1 | -1, wrap = false) => {
      const el = track.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      if (wrap && direction === 1 && el.scrollLeft >= max - 4) {
        el.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }
      el.scrollBy({ left: direction * step(), behavior: "smooth" });
    },
    [step]
  );

  const updateEdges = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft >= el.scrollWidth - el.clientWidth - 4 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    updateEdges();
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.3 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [updateEdges]);

  useEffect(() => {
    if (!autoPlay || paused || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => go(1, true), interval);
    return () => window.clearInterval(timer);
  }, [autoPlay, paused, visible, interval, go]);

  // Mouse drag. Touch and pen already scroll natively.
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || !track.current) return;
    drag.current = { x: event.clientX, left: track.current.scrollLeft, moved: false };
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const el = track.current;
    if (!drag.current || !el) return;
    const dx = event.clientX - drag.current.x;
    if (!drag.current.moved && Math.abs(dx) > 5) {
      drag.current.moved = true;
      el.style.scrollSnapType = "none";
      el.setPointerCapture(event.pointerId);
      setPaused(true);
    }
    if (drag.current.moved) el.scrollLeft = drag.current.left - dx;
  };
  const endDrag = () => {
    const el = track.current;
    if (!drag.current || !el) return;
    const moved = drag.current.moved;
    drag.current = null;
    if (!moved) return;
    el.style.scrollSnapType = "";
    // Settle on the nearest card.
    const width = step();
    if (width) el.scrollTo({ left: Math.round(el.scrollLeft / width) * width, behavior: "smooth" });
    // A drag must not also open the product it ended on.
    const swallow = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };
    el.addEventListener("click", swallow, { capture: true, once: true });
    window.setTimeout(() => el.removeEventListener("click", swallow, { capture: true }), 50);
  };

  const arrow =
    "absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full " +
    "border border-brand-border bg-brand-surface/95 text-brand-ink shadow-subtle transition " +
    "hover:border-brand-primary hover:text-brand-primary disabled:pointer-events-none disabled:opacity-0 sm:flex";

  return (
    <div
      className="group/carousel relative"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <button type="button" aria-label="Previous products" className={`${arrow} -left-3 xl:-left-5`} disabled={edges.start} onClick={() => go(-1)}>
        <ChevronLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <ul
        ref={track}
        onScroll={updateEdges}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDragStart={(e) => e.preventDefault()}
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 px-4 pb-4 sm:scroll-px-6 lg:scroll-px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-6 sm:gap-5 sm:px-6 lg:mx-0 lg:cursor-grab lg:px-0"
      >
        {children}
      </ul>
      <button type="button" aria-label="Next products" className={`${arrow} -right-3 xl:-right-5`} disabled={edges.end} onClick={() => go(1)}>
        <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </button>
    </div>
  );
}
