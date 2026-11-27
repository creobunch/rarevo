/** A four-pointed star, drawn on a 24-unit square. */
const STAR = "M12 0C12.6 6.6 17.4 11.4 24 12C17.4 12.6 12.6 17.4 12 24C11.4 17.4 6.6 12.6 0 12C6.6 11.4 11.4 6.6 12 0Z";

export interface SparklePoint {
  left: string;
  top: string;
  /** Size in pixels. */
  size: number;
}

/**
 * Decorative twinkling stars laid over a banner, staggered so they never
 * pulse together. Purely ornamental: hidden from assistive tech, and still
 * for visitors who ask for reduced motion (globals.css).
 */
export function Sparkles({ points, className = "text-white" }: { points: SparklePoint[]; className?: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`}>
      {points.map((point, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          className="absolute animate-twinkle fill-current"
          style={{ left: point.left, top: point.top, width: point.size, height: point.size, animationDelay: `${index * 0.55}s` }}
        >
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

/** A streak of light that crosses its (overflow-hidden) parent every few seconds. */
export function Glare({ className = "via-white/25", delay = 0 }: { className?: string; delay?: number }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute -inset-y-4 left-0 z-[1] w-1/5 animate-glare bg-gradient-to-r from-white/0 to-white/0 ${className}`}
      style={delay ? { animationDelay: `${delay}s` } : undefined}
    >
      {/* A thin bright core inside the soft streak. */}
      <span className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-white/30 blur-[1px]" />
    </span>
  );
}

/**
 * A slow glossy shimmer over a whole surface: a wide diagonal band of light
 * drifting back and forth, like a glaze catching the light.
 */
export function Sheen({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 z-[1] animate-sheen bg-[linear-gradient(115deg,transparent_30%,rgb(255_255_255/0.28)_45%,rgb(255_255_255/0.08)_52%,transparent_65%)] bg-[length:250%_100%] ${className}`}
    />
  );
}
