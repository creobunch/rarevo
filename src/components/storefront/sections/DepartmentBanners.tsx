import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { PromoBanner } from "@/theme/theme.config";
import { SafeImage } from "../ProductImage";
import { Glare, Sparkles } from "./Sparkles";

/**
 * The department banners (say, Perfumes and Cosmetics): the photograph with
 * an ivory frosted card on the side the model leaves clear, carrying an
 * eyebrow, the title, a line on the range, the department's live product and
 * brand counts, chips to its main categories and the call-to-action. The
 * whole picture links to the department; the chips are links of their own
 * above it. Phones get the plain ivory title and light pill instead. The
 * photograph stays clean; only the call-to-action carries a glare.
 */
export function DepartmentBanners({
  banners,
  stats,
}: {
  banners: PromoBanner[];
  /** Live counts per banner href. */
  stats: Record<string, { products: number; brands: number }>;
}) {
  return (
    <section className="grid gap-4 pb-8 sm:gap-5 sm:pb-12 lg:grid-cols-2" aria-label="Shop by department">
      {banners.map((banner, index) => {
        const right = banner.copySide === "right";
        const count = stats[banner.href];
        return (
          <div
            key={banner.href}
            className={`group relative isolate flex aspect-[16/9] items-center overflow-hidden rounded-brand-lg [container-type:inline-size] sm:aspect-[2/1] ${
              right ? "justify-end" : "justify-start"
            }`}
          >
            <Link href={banner.href} aria-hidden="true" tabIndex={-1} className="absolute inset-0 -z-10">
              <SafeImage
                src={banner.image}
                alt=""
                quality={90}
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            </Link>
            {/* Phones: the plain ivory title and light pill over a soft side wash. */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 -z-[5] sm:hidden ${
                right
                  ? "bg-gradient-to-l from-brand-ink/45 via-brand-ink/10 via-55% to-transparent"
                  : "bg-gradient-to-r from-brand-ink/45 via-brand-ink/10 via-55% to-transparent"
              }`}
            />
            <div className={`relative z-10 px-[6cqw] sm:hidden ${right ? "text-right" : ""}`}>
              <h2 className="text-[max(22px,7.5cqw)] font-semibold leading-tight text-brand-ivory [text-shadow:0_1px_14px_rgb(0_0_0/0.35)]">
                {banner.title}
              </h2>
              <Link href={banner.href} className="btn-pill-light mt-3">
                {banner.ctaText}
              </Link>
            </div>
            <div className="relative z-10 mx-[4cqw] hidden w-[42cqw] flex-col items-start rounded-brand-lg bg-brand-surface/80 p-[3cqw] text-left shadow-lift ring-1 ring-white/70 backdrop-blur-md sm:flex">
              <Sparkles
                className="text-brand-coral"
                points={[
                  { left: "88%", top: "8%", size: 14 },
                  { left: "76%", top: "22%", size: 8 },
                ]}
              />
              {banner.eyebrow && (
                <p className="text-[max(10px,1.5cqw)] font-medium uppercase tracking-[0.25em] text-brand-primary">{banner.eyebrow}</p>
              )}
              <h2 className="mt-[0.8cqw] text-[max(24px,5.2cqw)] font-semibold leading-none tracking-tight text-brand-primary-hover">
                {banner.title}
                <span className="text-brand-coral">.</span>
              </h2>
              {banner.subtitle && (
                <p className="mt-[1.2cqw] hidden text-[max(12px,1.75cqw)] leading-snug text-brand-muted-ink sm:block">{banner.subtitle}</p>
              )}
              {count && count.products > 0 && (
                <p className="mt-[1.2cqw] hidden items-center gap-[1cqw] text-[max(11px,1.45cqw)] font-medium text-brand-ink sm:flex">
                  <span>{count.products} products</span>
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-brand-coral" />
                  <span>{count.brands} brands</span>
                </p>
              )}
              {banner.links && banner.links.length > 0 && (
                <ul className="mt-[1.4cqw] hidden flex-wrap gap-[0.8cqw] sm:flex">
                  {banner.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="inline-block rounded-full bg-brand-tint px-[1.6cqw] py-[0.6cqw] text-[max(11px,1.4cqw)] font-medium text-brand-primary-hover ring-1 ring-brand-primary/15 transition-colors hover:bg-brand-primary hover:text-white"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              <Link href={banner.href} className="btn-pill-dark relative mt-[max(10px,2cqw)] overflow-hidden">
                {banner.ctaText} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                <Glare delay={0.8 + index * 1.8} />
              </Link>
            </div>
          </div>
        );
      })}
    </section>
  );
}
