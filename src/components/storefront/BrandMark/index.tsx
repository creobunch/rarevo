import React from "react";

/**
 * A brand's logo, or its name set in type when the theme has no logo for it,
 * so a newly stocked brand never leaves an empty tile.
 */
export function BrandMark({
  name,
  logo,
  className = "",
  loading = "lazy",
}: {
  name: string;
  logo?: string;
  className?: string;
  /** "eager" where lazy loading never fires, such as inside a moving marquee. */
  loading?: "lazy" | "eager";
}) {
  if (logo) {
    return (
      // Plain img: small, already-sized logo files of mixed formats.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logo} alt={name} loading={loading} className={`max-h-full max-w-full object-contain ${className}`} />
    );
  }
  return (
    <span
      className={`text-center font-heading text-xs font-semibold uppercase leading-tight tracking-[0.14em] text-brand-ink ${className}`}
    >
      {name}
    </span>
  );
}
