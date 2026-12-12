import React from "react";
import { withPublicProduct } from "@/lib/catalog/public-product";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { CalendarCheck, Crown, Lock, Sparkle } from "lucide-react";
import { canonicalUrl } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { getSessionUser } from "@/lib/auth/session";
import { isMembersOnly, isVipMember } from "@/lib/commerce/members";
import { ProductService } from "@/services/product.service";
import { RecommendationService } from "@/services/recommendation.service";
import { ProductCard } from "@/components/storefront/ProductCard";
import { EnquiryForm } from "@/components/storefront/EnquiryForm";
import { StarMark } from "@/components/storefront/rarevo/RarevoSections";

// Personal: who is signed in decides what the lounge says.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The members' lounge",
  description:
    "Rarevo VIP members can buy pieces from the members' collection and get priority for private showroom visits. Request membership here.",
  alternates: { canonical: canonicalUrl("/members") },
};

const PERKS = [
  { icon: Crown, title: "The members' collection", text: "Rare pieces reserved for members, shown here and in the showroom." },
  { icon: CalendarCheck, title: "Private visits, first", text: "Priority when you book time in our Palakkad showroom." },
  { icon: Sparkle, title: "Personal attention", text: "One team who knows your home, your taste and your orders." },
];

export default async function MembersPage() {
  const [user, catalog] = await Promise.all([
    getSessionUser().catch(() => null),
    ProductService.getProducts({ limit: 1000 }),
  ]);
  const vip = isVipMember(user);
  const collection = catalog.items.filter((product) => isMembersOnly(product));
  const withStats = withPublicProduct(await RecommendationService.withStats(collection));
  const firstName = user?.name?.split(" ")[0];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Members' lounge", path: "/members" }])} />

      <div className="store-container py-8 sm:py-12">
        <section className="relative isolate grid items-center gap-10 overflow-hidden rounded-brand-xl bg-brand-500 p-6 text-white sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/rarevo-mark-on-dark.svg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 bottom-0 -z-10 w-[520px] opacity-[0.05]"
          />
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.24em] text-brand-coral">
              <Crown className="h-4 w-4" aria-hidden="true" /> Rarevo VIP
            </p>
            <h1 className="mt-4 font-heading text-[40px] font-medium leading-[1] text-white sm:text-[64px]">
              {vip ? `Welcome to the lounge${firstName ? `, ${firstName}` : ""}` : "The members' lounge"}
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-white/75 sm:text-lg">
              {vip
                ? "As a Rarevo VIP you can buy every piece in the members' collection below, and your showroom visits come first."
                : "A members' collection and personal service for Rarevo's closest clients. Members are welcomed by invitation and on request."}
            </p>
            <div className="mt-8 flex flex-wrap gap-2">
              {vip ? (
                <>
                  <a href="#collection" className="btn-pill-light gap-2 px-6 py-3.5">
                    See the members&apos; collection
                  </a>
                  <Link href="/visit" className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm ring-1 ring-white/30 hover:bg-white/10">
                    <CalendarCheck className="h-4 w-4" aria-hidden="true" /> Book a private visit
                  </Link>
                </>
              ) : (
                <>
                  {!user && (
                    <Link href="/login?redirectTo=/members" className="btn-pill-light gap-2 px-6 py-3.5">
                      <Lock className="h-4 w-4" aria-hidden="true" /> Member sign in
                    </Link>
                  )}
                  <a href="#join" className={user ? "btn-pill-light gap-2 px-6 py-3.5" : "inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm ring-1 ring-white/30 hover:bg-white/10"}>
                    Request membership
                  </a>
                </>
              )}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] bg-brand-muted">
              <Image
                src="/brand/home/members-photo.webp"
                alt="A members' collection chair in the Rarevo showroom"
                fill
                priority
                sizes="(min-width: 1024px) 30vw, 85vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <ul className="grid gap-4 py-10 sm:grid-cols-3 sm:py-14">
          {PERKS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-brand-xl border border-brand-border bg-brand-surface p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-tint text-brand-primary">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <p className="mt-4 font-heading text-2xl font-medium text-brand-ink">{title}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-brand-muted-ink">{text}</p>
            </li>
          ))}
        </ul>

        {withStats.length > 0 && (
          <section id="collection" className="scroll-mt-28 py-4 sm:py-6" aria-labelledby="collection-title">
            <div className="mb-7 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow inline-flex items-center gap-2">
                  <StarMark className="h-3 w-3" /> Members only
                </p>
                <h2 id="collection-title" className="section-title mt-3">
                  The members&apos; collection
                </h2>
              </div>
              {!vip && (
                <p className="max-w-sm text-sm text-brand-muted-ink">
                  Everyone may look. Only VIP members can buy these pieces.
                </p>
              )}
            </div>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {withStats.map(({ product, stats }) => (
                <li key={product.id}>
                  <ProductCard product={product} stats={stats} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {!vip && (
          <section id="join" className="mx-auto max-w-3xl scroll-mt-28 py-12 sm:py-16" aria-labelledby="join-title">
            <div className="rounded-brand-xl border border-brand-border bg-brand-surface p-5 sm:p-8">
              <p className="eyebrow">Join</p>
              <h2 id="join-title" className="mt-3 font-heading text-3xl font-medium text-brand-ink sm:text-4xl">
                Request VIP membership
              </h2>
              <p className="mb-6 mt-2 text-sm leading-relaxed text-brand-muted-ink">
                {user
                  ? "We will look at your request and let you know. Membership is added to the account you are signed in with."
                  : "Tell us a little about yourself. Membership is added to your Rarevo account, so please register with the same email."}{" "}
                {!user && (
                  <Link href="/register?redirectTo=/members" className="font-medium text-brand-primary underline-offset-4 hover:underline">
                    Create an account
                  </Link>
                )}
              </p>
              <EnquiryForm
                type="membership"
                defaultName={user?.name}
                defaultEmail={user?.email}
                messageLabel="About you (optional)"
                messagePlaceholder="The rooms you are furnishing, pieces you love, or how you know Rarevo"
                submitLabel="Request membership"
                successTitle="Request received"
                successText="Thank you. Our team will be in touch about your membership."
              />
            </div>
          </section>
        )}
      </div>
    </>
  );
}
