"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Facebook,
  Globe,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Twitter,
  Youtube,
} from "lucide-react";
import { useTheme } from "@/theme/ThemeProvider";
import { CalendarCheck, Crown, Gem, Lock } from "lucide-react";
import { useConsent } from "@/features/consent/ConsentContext";
import { NewsletterSignup } from "@/components/storefront/NewsletterSignup";
import { getStoreContact, whatsappHref } from "@/lib/seo/site";

export interface FooterProps {
  categories?: { name: string; slug: string }[];
}

const HELP_LINKS = [
  { label: "Track my order", href: "/track-order" },
  { label: "Shipping policy", href: "/shipping-policy" },
  { label: "Refund & returns", href: "/refund-policy" },
  { label: "Contact us", href: "/contact" },
];

const COMPANY_LINKS = [
  { label: "Our story", href: "/about" },
  { label: "Book a private visit", href: "/visit" },
  { label: "Members' lounge", href: "/members" },
  { label: "Furniture care guide", href: "/care-guide" },
  { label: "Terms & conditions", href: "/terms" },
  { label: "Privacy policy", href: "/privacy-policy" },
];

/** Promises every store on this template keeps: each links to the page that backs it. */
const PROMISES = [
  { icon: Gem, title: "Premium pieces", text: "Chosen for craft and comfort", href: "/about" },
  { icon: CalendarCheck, title: "Private visits", text: "Our Palakkad showroom, by appointment", href: "/visit" },
  { icon: Crown, title: "Members' lounge", text: "The members' collection for VIPs", href: "/members" },
  { icon: Lock, title: "Secure checkout", text: "Encrypted payment, every order", href: "/refund-policy" },
];

/** An icon for a social profile URL, by its host. */
function socialIcon(url: string) {
  const host = url.toLowerCase();
  if (host.includes("instagram")) return { Icon: Instagram, label: "Instagram" };
  if (host.includes("facebook")) return { Icon: Facebook, label: "Facebook" };
  if (host.includes("youtube")) return { Icon: Youtube, label: "YouTube" };
  if (host.includes("twitter") || host.includes("x.com")) return { Icon: Twitter, label: "X" };
  return { Icon: Globe, label: "Website" };
}

/**
 * Footer as a marketplace closes a page: a row of store promises, a
 * newsletter card, then the brand block beside Shop, Help and Company
 * columns, the store's name set large as a watermark, and a copyright row.
 * Contact lines and social icons render only when the deployment supplies
 * them, so no store ever shows placeholder numbers or dead profiles.
 */
export function Footer({ categories = [] }: FooterProps) {
  const { theme } = useTheme();
  const { reopen } = useConsent();

  const { email, salesEmail, phone, whatsapp, addressLocality: city, addressRegion: region, socialProfiles } = getStoreContact();

  const trackingConfigured = Boolean(
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
      process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ||
      process.env.NEXT_PUBLIC_GTM_ID ||
      process.env.NEXT_PUBLIC_META_PIXEL_ID
  );

  const linkClass = "inline-flex items-center gap-1.5 text-white/75 transition-colors hover:text-white";

  return (
    <footer className="mt-6 text-[15px] text-white">
      {/* Promises, on the page's own background. */}
      <div className="store-container">
        <ul className="grid grid-cols-2 gap-3 pb-6 lg:grid-cols-4 lg:gap-5">
          {PROMISES.map(({ icon: Icon, title, text, href }) => (
            <li key={title}>
              <Link
                href={href}
                className="group flex h-full items-center gap-3 rounded-brand-lg bg-brand-surface p-3.5 ring-1 ring-brand-border transition-shadow hover:shadow-lift sm:p-4"
              >
                <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-primary">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-brand-ink">{title}</span>
                  <span className="hidden text-xs text-brand-muted-ink sm:block">{text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <div className="relative isolate overflow-hidden rounded-t-[32px] bg-brand-500">
        <span aria-hidden="true" className="absolute -left-32 -top-40 -z-10 h-96 w-96 rounded-full border border-white/10" />
        <span aria-hidden="true" className="absolute -right-24 top-20 -z-10 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />

        <div className="store-container pt-10 lg:pt-14">
          {/* Newsletter card. */}
          <div className="grid items-center gap-5 rounded-brand-lg bg-white/[0.06] p-6 ring-1 ring-white/10 backdrop-blur sm:p-8 lg:grid-cols-[1fr_minmax(0,460px)] lg:gap-10">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-brand-coral">The Rarevo letter</p>
              <h3 className="mt-1.5 text-[28px] font-medium leading-tight text-white sm:text-4xl">New pieces, first</h3>
              <p className="mt-1.5 text-sm text-white/70">One email when new pieces arrive in the showroom. Unsubscribe any time.</p>
            </div>
            <NewsletterSignup source="footer" />
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 py-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-8 lg:py-14">
            {/* Brand and contact. */}
            <div className="col-span-2 space-y-5 lg:col-span-1">
              <Link href="/" aria-label={`${theme.brand.name} home`} className="inline-block">
                {theme.brand.logoOnDarkUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={theme.brand.logoOnDarkUrl} alt={theme.brand.name} width={150} height={108} className="h-24 w-auto" />
                ) : (
                  <span className="font-wordmark text-3xl font-semibold">{theme.brand.name}</span>
                )}
              </Link>
              {theme.brand.tagline && <p className="max-w-xs text-sm text-white/70">{theme.brand.tagline}</p>}
              <address className="flex flex-wrap gap-2 not-italic">
                {whatsapp && (
                  <ContactPill href={whatsappHref(whatsapp)} external icon={<MessageCircle className="h-4 w-4" />}>
                    WhatsApp us
                  </ContactPill>
                )}
                {phone && (
                  <ContactPill href={`tel:${phone.replace(/\s/g, "")}`} icon={<Phone className="h-4 w-4" />}>
                    {phone}
                  </ContactPill>
                )}
                {email && (
                  <ContactPill href={`mailto:${email}`} icon={<Mail className="h-4 w-4" />}>
                    {email}
                  </ContactPill>
                )}
                {!phone && !email && !whatsapp && (
                  <ContactPill href="/contact" icon={<Mail className="h-4 w-4" />}>
                    Contact us
                  </ContactPill>
                )}
              </address>
              {salesEmail && salesEmail !== email && (
                <p className="text-sm text-white/70">
                  Projects and bulk orders:{" "}
                  <a href={`mailto:${salesEmail}`} className="text-white underline-offset-2 hover:underline">
                    {salesEmail}
                  </a>
                </p>
              )}
              {city && (
                <p className="flex items-center gap-1.5 text-sm text-white/70">
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  {[city, region].filter(Boolean).join(", ")}
                </p>
              )}
              {socialProfiles.length > 0 && (
                <ul className="flex gap-2">
                  {socialProfiles.map((url) => {
                    const { Icon, label } = socialIcon(url);
                    return (
                      <li key={url}>
                        <a
                          href={url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={label}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 transition-colors hover:bg-brand-primary"
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {categories.length > 0 && (
              <FooterColumn id="footer-shop" title="Shop">
                {categories.slice(0, 6).map((category) => (
                  <li key={category.slug}>
                    <Link href={`/categories/${category.slug}`} className={linkClass}>
                      {category.name}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/products" className={`${linkClass} font-medium text-brand-coral hover:text-brand-coral`}>
                    Shop all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </li>
              </FooterColumn>
            )}

            <FooterColumn id="footer-help" title="Help">
              {HELP_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
              {trackingConfigured && (
                <li>
                  {/* Consent must be as easy to withdraw as it was to give. */}
                  <button type="button" onClick={reopen} className={linkClass}>
                    Cookie settings
                  </button>
                </li>
              )}
            </FooterColumn>

            <FooterColumn id="footer-company" title="Company">
              {COMPANY_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={linkClass}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </FooterColumn>
          </div>
        </div>

        {/* The store's name as a watermark across the foot. */}
        <p
          aria-hidden="true"
          className="pointer-events-none select-none whitespace-nowrap text-center font-wordmark text-[16vw] font-medium lowercase leading-[0.8] text-white/[0.05] lg:text-[13rem]"
        >
          {theme.brand.name}
        </p>

        <div className="border-t border-white/10">
          <div className="store-container flex flex-col gap-2 py-5 text-sm text-white/70 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Copyright &copy; {new Date().getFullYear()} {theme.brand.name}. All rights reserved.
            </p>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Secure encrypted checkout
              </span>
              <span>
                Site by{" "}
                <a
                  href="https://creobunch.com"
                  target="_blank"
                  rel="noopener"
                  className="text-white underline underline-offset-2 transition-colors hover:text-brand-coral"
                >
                  Creobunch
                </a>
              </span>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <nav aria-labelledby={id}>
      <h3 id={id} className="mb-4 text-xs font-semibold uppercase tracking-[0.22em] text-brand-coral">
        {title}
      </h3>
      <ul className="space-y-3 text-sm">{children}</ul>
    </nav>
  );
}

function ContactPill({
  href,
  icon,
  external = false,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  external?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/15 transition-colors hover:bg-white/20"
    >
      <span aria-hidden="true" className="text-brand-coral">
        {icon}
      </span>
      {children}
    </a>
  );
}
