import React from "react";
import Image from "next/image";
import type { Metadata } from "next";
import { CalendarCheck, Coffee, MapPin, MessageCircle, Phone, Ruler } from "lucide-react";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { VisitForm } from "@/components/storefront/VisitForm";
import { StarMark } from "@/components/storefront/rarevo/RarevoSections";

export const metadata: Metadata = {
  title: "Book a private showroom visit",
  description:
    "Book a private visit to the Rarevo furniture showroom in Palakkad, Kerala. Tell us what you are looking for and we will have it ready for you.",
  alternates: { canonical: canonicalUrl("/visit") },
};

const STEPS = [
  { icon: CalendarCheck, title: "Choose a day", text: "Tell us when suits you and what you would like to see." },
  { icon: MessageCircle, title: "We confirm", text: "Our team calls or messages you to confirm the time." },
  { icon: Coffee, title: "Your private visit", text: "Unhurried time with the pieces, and someone to answer every question." },
];

export default function VisitPage() {
  const contact = getStoreContact();
  const address = [contact.streetAddress, contact.addressLocality, contact.addressRegion].filter(Boolean).join(", ");

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Book a private visit", path: "/visit" }])} />

      <div className="store-container py-8 sm:py-12">
        <section className="grid items-center gap-10 overflow-hidden rounded-brand-xl bg-candy-mint p-6 sm:p-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
          <div>
            <p className="eyebrow inline-flex items-center gap-2">
              <StarMark className="h-3 w-3" /> By appointment
            </p>
            <h1 className="mt-4 font-heading text-[40px] font-medium leading-[1] text-brand-ink sm:text-[64px]">
              A private visit to the Rarevo showroom
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-brand-muted-ink sm:text-lg">
              Furniture is something you should feel before it comes home. Book a private visit to our Palakkad showroom
              and we will have the pieces you are interested in ready for you.
            </p>
            <ul className="mt-8 grid gap-5 sm:grid-cols-3">
              {STEPS.map(({ icon: Icon, title, text }, i) => (
                <li key={title} className="border-t border-brand-border-strong pt-4">
                  <p className="flex items-center gap-2 text-sm font-medium text-brand-ink">
                    <span className="text-xs text-brand-faint-ink">0{i + 1}</span>
                    <Icon className="h-4 w-4 text-brand-primary" aria-hidden="true" /> {title}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-brand-muted-ink">{text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] bg-white">
              <Image
                src="/brand/home/showroom-photo.webp"
                alt="The Rarevo showroom, prepared for a private visit"
                fill
                priority
                sizes="(min-width: 1024px) 34vw, 90vw"
                className="object-cover"
              />
            </div>
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-8 py-12 sm:py-16 lg:grid-cols-12 lg:gap-12" aria-labelledby="visit-form-title">
          <div className="rounded-brand-xl border border-brand-border bg-brand-surface p-5 sm:p-8 lg:col-span-7">
            <h2 id="visit-form-title" className="font-heading text-3xl font-medium text-brand-ink">
              Request your visit
            </h2>
            <p className="mb-6 mt-2 text-sm text-brand-muted-ink">It takes a minute. We will be in touch to confirm.</p>
            <VisitForm />
          </div>

          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-brand-xl bg-brand-500 p-6 text-white sm:p-8">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-brand-coral">The showroom</p>
              <p className="mt-3 font-heading text-3xl font-medium">Rarevo, Palakkad</p>
              {address && (
                <p className="mt-4 flex items-start gap-2 text-sm text-white/80">
                  <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" /> {address}
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-2">
                {contact.whatsapp && (
                  <a
                    href={whatsappHref(contact.whatsapp, "Hello Rarevo, I would like to book a private showroom visit.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill-light gap-2 px-5 py-3"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp us
                  </a>
                )}
                {contact.phone && (
                  <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm ring-1 ring-white/30 hover:bg-white/10">
                    <Phone className="h-4 w-4" aria-hidden="true" /> {contact.phone}
                  </a>
                )}
              </div>
            </div>
            <div className="rounded-brand-xl border border-brand-border bg-brand-surface p-6">
              <p className="flex items-center gap-2 font-medium text-brand-ink">
                <Ruler className="h-4 w-4 text-brand-primary" aria-hidden="true" /> Bring your measurements
              </p>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted-ink">
                Room sizes, a few photos and the width of your doors help us suggest pieces that fit beautifully and arrive
                without trouble.
              </p>
            </div>
          </aside>
        </section>
      </div>
    </>
  );
}
