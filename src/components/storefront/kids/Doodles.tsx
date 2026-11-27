import React from "react";

/**
 * Hand-drawn marks in the logo's own line style: round caps, a confident
 * warm-black stroke. They decorate, so every one is aria-hidden, and their
 * gentle drift stops for reduced motion (globals.css).
 */

type DoodleProps = { className?: string; style?: React.CSSProperties };

export function Squiggle({ className = "", style }: DoodleProps) {
  return (
    <svg viewBox="0 0 220 24" fill="none" aria-hidden="true" className={className} style={style} preserveAspectRatio="none">
      <path
        d="M4 16c14-10 24-10 36 0s22 10 36 0 24-10 36 0 22 10 36 0 24-10 36 0 22 10 28 2"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Star({ className = "", style }: DoodleProps) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={className} style={style}>
      <path
        d="M24 4c2 9 6 14 18 17-12 3-16 8-18 23-2-15-6-20-18-23 12-3 16-8 18-17Z"
        fill="currentColor"
        stroke="#1e1a1b"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Heart({ className = "", style }: DoodleProps) {
  return (
    <svg viewBox="0 0 48 44" aria-hidden="true" className={className} style={style}>
      <path
        d="M24 40S5 28 5 15C5 8 10 4 15.5 4c4 0 7 2.5 8.5 6 1.5-3.5 4.5-6 8.5-6C38 4 43 8 43 15c0 13-19 25-19 25Z"
        fill="currentColor"
        stroke="#1e1a1b"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Sparkle({ className = "", style }: DoodleProps) {
  return (
    <svg viewBox="0 0 40 40" fill="none" aria-hidden="true" className={className} style={style}>
      <path d="M20 4v10M20 26v10M4 20h10M26 20h10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Swirl({ className = "", style }: DoodleProps) {
  return (
    <svg viewBox="0 0 80 80" fill="none" aria-hidden="true" className={className} style={style}>
      <path
        d="M40 40c0-4 6-4 6 1 0 7-12 8-13-1-1-11 17-14 21-2 4 13-11 22-24 17C14 50 14 26 30 20c19-7 38 6 36 26"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** The cherry brandmark from the logo artwork. */
export function CherryMark({ className = "" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/brand/little-cherries-mark.svg" alt="" aria-hidden="true" className={className} width={48} height={48} />
  );
}

export const candyBg = {
  blush: "bg-candy-blush",
  peach: "bg-candy-peach",
  butter: "bg-candy-butter",
  mint: "bg-candy-mint",
  sky: "bg-candy-sky",
  lilac: "bg-candy-lilac",
} as const;
