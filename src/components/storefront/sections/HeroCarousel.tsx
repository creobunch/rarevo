"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { HERO_SIZES, frameStyle, type DesignSlide } from "@/theme/home-design";
import { SafeImage } from "../ProductImage";
import { Glare, Sparkles } from "./Sparkles";

/** How long each slide stays before the next slides in. */
const INTERVAL_MS = 6000;

/**
 * The homepage hero as a slider of artwork banners, in the manner of the
 * large marketplace storefronts: a row of dashes under the banner shows the
 * current slide filling up, and the slider moves on when it is full. It keeps
 * rotating under the pointer, pauses while a keyboard user is inside it,
 * swipes on touch, and never auto-advances for visitors who ask for reduced
 * motion. Slides out of view are inert, so their links are neither tabbable
 * nor announced.
 */
export function HeroCarousel({ slides: allSlides }: { slides: DesignSlide[] }) {
  const slides = allSlides.filter((slide) => slide.enabled);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex((next + count) % count), [count]);

  // Starts true so nothing animates until the preference is known; detected
  // after mount so server and client render the same markup.
  const [reducedMotion, setReducedMotion] = useState(true);
  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  return (
    <div
      className="relative"
      aria-roledescription="carousel"
      aria-label="Featured"
      // Keyboard focus pauses; a mouse click on an arrow or dot does not.
      onFocusCapture={(event) => {
        if ((event.target as HTMLElement).matches(":focus-visible")) setPaused(true);
      }}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(event) => {
        touchStartX.current = event.touches[0].clientX;
      }}
      onTouchEnd={(event) => {
        if (touchStartX.current === null) return;
        const distance = event.changedTouches[0].clientX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(distance) > 40) go(index + (distance < 0 ? 1 : -1));
      }}
    >
      <div className="overflow-hidden">
        <div
          className="flex transition-transform duration-700 ease-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {slides.map((slide, slideIndex) => {
            const current = slideIndex === index;
            return (
              <div
                key={slide.id}
                role="group"
                aria-roledescription="slide"
                aria-label={`${slideIndex + 1} of ${count}: ${slide.title}`}
                aria-hidden={!current}
                inert={!current}
                className="w-full shrink-0"
              >
                {(["mobile", "desktop"] as const).map((variant) => (
                  <div key={variant} className={variant === "mobile" ? "sm:hidden" : "hidden sm:block"}>
                    <HeroSlideCanvas slide={slide} variant={variant} priority={slideIndex === 0} />
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-[calc(50%-14px)] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-brand-surface/80 text-brand-ink shadow-sm backdrop-blur transition-colors hover:bg-brand-surface sm:flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-[calc(50%-14px)] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-brand-surface/80 text-brand-ink shadow-sm backdrop-blur transition-colors hover:bg-brand-surface sm:flex"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Progress dashes under the banner: the current one fills over the
              slide's time and moves the slider on when full. */}
          <div className="flex justify-center gap-1 bg-brand-ivory py-1.5">
            {slides.map((slide, slideIndex) => {
              const current = slideIndex === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(slideIndex)}
                  aria-label={`Show slide ${slideIndex + 1}`}
                  aria-current={current}
                  className="group/dash px-0.5 py-1.5"
                >
                  <span
                    className={`relative block h-1 overflow-hidden rounded-full transition-all duration-300 ${
                      current
                        ? "w-10 bg-brand-secondary/20"
                        : "w-5 bg-brand-secondary/20 group-hover/dash:bg-brand-secondary/40"
                    }`}
                  >
                    {current && (
                      <span
                        key={index}
                        className={`absolute inset-0 origin-left rounded-full bg-brand-secondary ${
                          reducedMotion ? "" : "animate-progress"
                        }`}
                        style={{
                          animationDuration: `${INTERVAL_MS}ms`,
                          animationPlayState: paused ? "paused" : "running",
                        }}
                        onAnimationEnd={() => {
                          if (!reducedMotion) go(index + 1);
                        }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * One hero banner at one breakpoint. Shared with the admin Homepage Designer,
 * so what the merchant arranges is exactly what shoppers see. Copy is live
 * text sized in container units, so it scales with the picture as if it were
 * set into the artwork; `editor` exposes the text block for dragging.
 */
export function HeroSlideCanvas({
  slide,
  variant,
  priority = false,
  editor,
}: {
  slide: DesignSlide;
  variant: "desktop" | "mobile";
  priority?: boolean;
  editor?: {
    textRef?: React.Ref<HTMLDivElement>;
    onTextPointerDown?: (event: React.PointerEvent) => void;
    textClassName?: string;
  };
}) {
  const art = slide[variant];
  const size = HERO_SIZES[variant];
  const mobile = variant === "mobile";
  const light = slide.tone === "light";
  const interactive = !editor;

  return (
    <div className="relative overflow-hidden [container-type:inline-size]" style={{ aspectRatio: `${size.width} / ${size.height}` }}>
      <SafeImage
        quality={90}
        priority={priority}
        src={art.src}
        alt=""
        sizes={mobile ? "100vw" : "(min-width: 1440px) 1400px, 100vw"}
        className="object-cover"
        style={frameStyle(art)}
      />
      {/* The whole banner opens the slide's page; the button stays as the
          visible, focusable call to action. */}
      {interactive && <Link href={slide.href} tabIndex={-1} aria-hidden="true" className="absolute inset-0" />}

      <div
        ref={editor?.textRef}
        onPointerDown={editor?.onTextPointerDown}
        className={`absolute isolate ${interactive ? "pointer-events-none" : ""} ${
          mobile ? "flex w-[86cqw] -translate-x-1/2 flex-col items-center text-center" : "flex w-[38cqw] -translate-y-1/2 flex-col items-start"
        } before:absolute before:-inset-[5cqw] before:-z-10 ${
          light
            ? "before:bg-[radial-gradient(closest-side,rgb(30_26_27/0.45),transparent)]"
            : "before:bg-[radial-gradient(closest-side,rgb(255_253_249/0.7),transparent)]"
        } ${editor?.textClassName ?? ""}`}
        style={
          mobile
            ? // textY marks the top of the button; the copy stacks above it.
              { left: `${art.textX}%`, bottom: `calc(${100 - art.textY}% - 11cqw)` }
            : { left: `${art.textX}%`, top: `${art.textY}%` }
        }
      >
        {!mobile && (
          <Sparkles
            className="text-brand-coral"
            points={[
              { left: "92%", top: "-6%", size: 18 },
              { left: "84%", top: "18%", size: 10 },
              { left: "-4%", top: "6%", size: 12 },
            ]}
          />
        )}
        {slide.eyebrow && (
          <p
            className={`font-medium uppercase tracking-[0.3em] ${light ? "text-white/90" : "text-brand-primary"} ${
              mobile ? "text-[2.7cqw]" : "text-[max(10px,0.8cqw)]"
            }`}
          >
            {slide.eyebrow}
          </p>
        )}
        <h2
          className={`font-semibold leading-[1.08] tracking-tight ${light ? "text-white" : "text-brand-primary-hover"} ${
            mobile ? "mt-[1.5cqw] text-[7.2cqw]" : "mt-[0.9cqw] text-[4.1cqw]"
          }`}
        >
          {slide.title}
        </h2>
        {slide.subtitle && !mobile && (
          <p className={`mt-[1cqw] hidden text-[1.4cqw] md:block ${light ? "text-white/85" : "text-brand-muted-ink"}`}>{slide.subtitle}</p>
        )}
        {!mobile && slide.highlights.length > 0 && (
          <ul className="mt-[1.4cqw] hidden flex-wrap gap-[0.6cqw] lg:flex">
            {slide.highlights.filter(Boolean).map((point) => (
              <li
                key={point}
                className="flex items-center gap-[0.5cqw] rounded-full bg-white/70 px-[1cqw] py-[0.45cqw] text-[max(11px,0.95cqw)] font-medium text-brand-primary-hover ring-1 ring-brand-primary/15 backdrop-blur"
              >
                <Check className="h-[max(11px,0.95cqw)] w-[max(11px,0.95cqw)]" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        )}
        {interactive ? (
          <Link
            href={slide.href}
            className={`${light ? "btn-pill-light" : "btn-pill-dark"} pointer-events-auto relative overflow-hidden whitespace-nowrap ${
              mobile ? "mt-[4cqw] px-[6cqw] py-[3cqw] text-[3.8cqw]" : "mt-[1.8cqw] px-[max(18px,2cqw)] py-[max(9px,0.95cqw)] text-[max(13px,1.05cqw)]"
            }`}
          >
            {slide.ctaText}
            <Glare className="via-white/35" delay={1.5} />
          </Link>
        ) : (
          <span
            className={`${light ? "btn-pill-light" : "btn-pill-dark"} relative whitespace-nowrap ${
              mobile ? "mt-[4cqw] px-[6cqw] py-[3cqw] text-[3.8cqw]" : "mt-[1.8cqw] px-[max(18px,2cqw)] py-[max(9px,0.95cqw)] text-[max(13px,1.05cqw)]"
            }`}
          >
            {slide.ctaText}
          </span>
        )}
      </div>
    </div>
  );
}
