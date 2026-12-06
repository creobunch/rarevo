import React from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CalendarCheck, MapPin, MessageCircle, Phone } from "lucide-react";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { StarMark } from "@/components/storefront/rarevo/RarevoSections";
import { rarevoHome } from "@/theme/rarevo.content";

export const metadata: Metadata = {
  title: "Our story",
  description:
    "Rarevo is a premium furniture showroom in Palakkad, Kerala, for people who want fewer, better pieces. Now open online.",
  alternates: { canonical: canonicalUrl("/about") },
};

const VALUES = [
  { title: "Fewer, better pieces", body: "We would rather show you one sofa we believe in than ten we don't." },
  { title: "Craft you can see", body: "Frames, seating and upholstery are what we look at first, and what we will happily show you." },
  { title: "Made for real homes", body: "Beautiful, yes, but also comfortable, practical and made for everyday life in Kerala." },
  { title: "A person, not a ticket", body: "From the first question to delivery day, you talk to people who know the pieces." },
];

export default function AboutPage() {
  const contact = getStoreContact();
  const { story } = rarevoHome;
  const address = [contact.streetAddress, contact.addressLocality, contact.addressRegion].filter(Boolean).join(", ");

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Our story", path: "/about" }])} />

      <div className="store-container py-8 sm:py-12">
        <section className="grid items-center gap-10 overflow-hidden rounded-brand-xl bg-candy-blush p-6 sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <p className="eyebrow inline-flex items-center gap-2">
              <StarMark className="h-3 w-3" /> {story.eyebrow}
            </p>
            <h1 className="mt-4 font-heading text-[40px] font-medium leading-[1] text-brand-ink sm:text-[64px]">{story.title}</h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-brand-muted-ink sm:text-lg">{story.body}</p>
            <div className="mt-8 flex flex-wrap gap-2">
              <Link href="/products" className="btn-action-primary px-6">
                Explore the collection <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/visit" className="btn-action-secondary px-6">
                <CalendarCheck className="h-4 w-4" aria-hidden="true" /> Book a private visit
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <div className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] bg-white">
              <Image src="/brand/home/story-photo.webp" alt={story.image.alt} fill priority sizes="(min-width: 1024px) 30vw, 85vw" className="object-cover" />
            </div>
          </div>
        </section>

        <section className="py-14 sm:py-20" aria-labelledby="values-title">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <p className="eyebrow">What we believe</p>
            <h2 id="values-title" className="section-title mt-3">
              Why Rarevo exists
            </h2>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value, i) => (
              <li key={value.title} className="rounded-brand-xl border border-brand-border bg-brand-surface p-6">
                <p className="font-heading text-4xl font-medium text-brand-accent">0{i + 1}</p>
                <p className="mt-3 font-heading text-2xl font-medium text-brand-ink">{value.title}</p>
                <p className="mt-2 text-sm leading-relaxed text-brand-muted-ink">{value.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-6 rounded-brand-xl bg-brand-900 p-6 text-white sm:p-12 lg:grid-cols-[1.2fr_1fr] lg:items-center" aria-label="Visit us">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-brand-coral">Visit us</p>
            <h2 className="mt-3 font-heading text-4xl font-medium text-white sm:text-5xl">Come and sit in it first</h2>
            <p className="mt-4 max-w-lg text-white/75">
              The best way to choose furniture is in person. Book a private visit to our Palakkad showroom, or message us
              and we will help from wherever you are.
            </p>
            {address && (
              <p className="mt-5 flex items-start gap-2 text-sm text-white/80">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" /> {address}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Link href="/visit" className="btn-pill-light gap-2 px-6 py-3.5">
              <CalendarCheck className="h-4 w-4" aria-hidden="true" /> Book a private visit
            </Link>
            {contact.whatsapp && (
              <a
                href={whatsappHref(contact.whatsapp)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm ring-1 ring-white/30 hover:bg-white/10"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
              </a>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm ring-1 ring-white/30 hover:bg-white/10">
                <Phone className="h-4 w-4" aria-hidden="true" /> {contact.phone}
              </a>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
