import React from "react";

/**
 * The storefront's own fine-line icon set: one stroke weight, rounded ends and
 * a faint duotone fill, drawn for the brand rather than taken from a generic
 * library, so every promise and feature reads as one family.
 */

type IconProps = React.SVGProps<SVGSVGElement>;

function Svg({ children, ...props }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

const tint = { fill: "currentColor", fillOpacity: 0.12, stroke: "none" } as const;

/** Cotton boll: the fabric promise. */
export function CottonIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M7.4 13.2a3 3 0 0 1-.5-5.9A3.3 3.3 0 0 1 12 4.3a3.3 3.3 0 0 1 5.1 3 3 3 0 0 1-.5 5.9Z" {...tint} />
      <path d="M7.4 13.2a3 3 0 0 1-.5-5.9A3.3 3.3 0 0 1 12 4.3a3.3 3.3 0 0 1 5.1 3 3 3 0 0 1-.5 5.9" />
      <path d="M12 7.6v2.6M9.4 9.4l.9 1.2M14.6 9.4l-.9 1.2" />
      <path d="M6 13.2c1.6 2.3 3.7 3.4 6 3.4s4.4-1.1 6-3.4" />
      <path d="M9.2 16.1 8.2 19M14.8 16.1l1 2.9M12 16.6V20.5" />
    </Svg>
  );
}

/** Two sparkles: prints with personality. */
export function PrintIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M10 3.5c.5 3.4 2.1 5 5.5 5.5-3.4.5-5 2.1-5.5 5.5-.5-3.4-2.1-5-5.5-5.5 3.4-.5 5-2.1 5.5-5.5Z" {...tint} />
      <path d="M10 3.5c.5 3.4 2.1 5 5.5 5.5-3.4.5-5 2.1-5.5 5.5-.5-3.4-2.1-5-5.5-5.5 3.4-.5 5-2.1 5.5-5.5Z" />
      <path d="M17 14c.3 1.8 1.2 2.7 3 3-1.8.3-2.7 1.2-3 3-.3-1.8-1.2-2.7-3-3 1.8-.3 2.7-1.2 3-3Z" />
    </Svg>
  );
}

/** Tee over shorts: coordinated sets. */
export function SetIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M8.5 3.5 5 5.2l1.2 3 1.3-.5V12h9V7.7l1.3.5 1.2-3-3.5-1.7a3 3 0 0 1-5.5 0Z" {...tint} />
      <path d="M9.3 3.5 5 5.2l1.2 3 1.3-.5V12h9V7.7l1.3.5 1.2-3-4.3-1.7a2.75 2.75 0 0 1-5.4 0Z" />
      <path d="M7.5 14.5h9l.7 6h-3.7L12 17l-1.5 3.5H6.8l.7-6Z" />
    </Svg>
  );
}

/** Ruler: sizes and fit. */
export function SizeIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3.6 15.6 15.6 3.6l4.8 4.8-12 12z" {...tint} />
      <path d="M3.6 15.6 15.6 3.6l4.8 4.8-12 12z" />
      <path d="m7 12.2 1.5 1.5M9.4 9.8l2.2 2.2M11.8 7.4l1.5 1.5M14.2 5l2.2 2.2" />
    </Svg>
  );
}

/** Delivery van. */
export function DeliveryIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M3 7.5h10.5v8.5H3z" {...tint} />
      <path d="M3 7.5h10.5v8.5H3zM13.5 10.5h3.7l2.8 3V16h-6.5" />
      <circle cx="7" cy="17.2" r="1.7" />
      <circle cx="16.8" cy="17.2" r="1.7" />
      <path d="M5.5 10.5h4" />
    </Svg>
  );
}

/** Shield with a check: secure checkout. */
export function SecureIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 3.2 5 5.8v5.4c0 4.3 3 7.6 7 9.1 4-1.5 7-4.8 7-9.1V5.8l-7-2.6Z" {...tint} />
      <path d="M12 3.2 5 5.8v5.4c0 4.3 3 7.6 7 9.1 4-1.5 7-4.8 7-9.1V5.8l-7-2.6Z" />
      <path d="m9.2 12 2 2 3.8-4" />
    </Svg>
  );
}

/** Speech bubble: help on WhatsApp. */
export function ChatIcon(props: IconProps) {
  return (
    <Svg {...props}>
      <path d="M12 4c4.7 0 8 3 8 6.8s-3.3 6.8-8 6.8c-1 0-2-.1-2.8-.4L5 19l.9-3.6C4.7 14.2 4 12.6 4 10.8 4 7 7.3 4 12 4Z" {...tint} />
      <path d="M12 4c4.7 0 8 3 8 6.8s-3.3 6.8-8 6.8c-1 0-2-.1-2.8-.4L5 19l.9-3.6C4.7 14.2 4 12.6 4 10.8 4 7 7.3 4 12 4Z" />
      <path d="M8.6 10.9h.01M12 10.9h.01M15.4 10.9h.01" strokeWidth={2} />
    </Svg>
  );
}

/** Four-point star: the separator in the promise ticker. */
export function TwinkleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path fill="currentColor" d="M12 2c.7 5.4 4.6 9.3 10 10-5.4.7-9.3 4.6-10 10-.7-5.4-4.6-9.3-10-10 5.4-.7 9.3-4.6 10-10Z" />
    </svg>
  );
}

/**
 * The frame every icon sits in: a pearl-like disc (white into the brand tint),
 * a hairline cherry ring with a second ring just outside it, and a soft
 * coloured shadow. Quiet at rest; the icon turns white on cherry on hover
 * when the badge sits in a `group`.
 */
export function IconBadge({
  children,
  size = "md",
  className = "",
}: {
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const box = { sm: "h-10 w-10 [&>svg]:h-5 [&>svg]:w-5", md: "h-12 w-12 [&>svg]:h-6 [&>svg]:w-6", lg: "h-14 w-14 [&>svg]:h-7 [&>svg]:w-7" }[size];
  return (
    <span
      className={`relative grid flex-shrink-0 place-items-center rounded-full bg-gradient-to-br from-white via-white to-brand-tint text-brand-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_10px_22px_-12px_rgba(214,0,28,0.55)] ring-1 ring-brand-primary/20 transition-colors duration-300 after:pointer-events-none after:absolute after:-inset-[5px] after:rounded-full after:border after:border-brand-primary/10 group-hover:bg-brand-primary group-hover:from-brand-primary group-hover:via-brand-primary group-hover:to-brand-primary group-hover:text-white ${box} ${className}`}
    >
      {children}
    </span>
  );
}
