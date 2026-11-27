import React from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, MapPin, MessageCircle, Phone } from "lucide-react";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { CherryMark, Heart, Squiggle, Star } from "@/components/storefront/kids/Doodles";
import { kidsHome } from "@/theme/kids.content";

export const metadata: Metadata = {
  title: "Our story",
  description:
    "Little Cherries makes premium 100% cotton kids wear for ages 2 to 8 in Mohamed Bin Zayed City, Abu Dhabi. Clothes as unique and full of life as the children who wear them.",
  alternates: { canonical: canonicalUrl("/about") },
};

const VALUES = [
  { title: "Comfort first", body: "100% cotton that breathes in the UAE heat and stays soft on sensitive skin.", candy: "bg-candy-mint" },
  { title: "Made to be played in", body: "Easy shapes, coordinated sets and prints sturdy enough for everyday adventures.", candy: "bg-candy-butter" },
  { title: "Full of personality", body: "Dinosaurs, cherries, rockets and lions: prints that let little ones show who they are.", candy: "bg-candy-blush" },
  { title: "Help from real people", body: "Questions about sizing or an order? Message us on WhatsApp and we'll help.", candy: "bg-candy-sky" },
];

export default function AboutPage() {
  const contact = getStoreContact();
  const { story } = kidsHome;

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Our story", path: "/about" }])} />

      <div className="store-container py-8 sm:py-12">
        <section className="relative isolate overflow-hidden rounded-brand-xl bg-candy-blush px-6 py-12 sm:px-12 sm:py-16">
          <Star className="absolute right-10 top-10 h-10 w-10 animate-bob text-candy-butter" />
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-white/80 py-1.5 pl-1.5 pr-4 text-xs font-extrabold uppercase tracking-[0.14em] ring-1 ring-brand-border">
                <CherryMark className="h-7 w-7" /> Our story
              </p>
              <h1 className="mt-5 font-heading text-4xl font-semibold leading-[1.05] sm:text-6xl">
                Clothes as full of life as{" "}
                <span className="relative inline-block text-brand-primary">
                  they are
                  <Squiggle className="absolute -bottom-2 left-0 h-3 w-full text-brand-primary" />
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-brand-muted-ink">{story.body}</p>
            </div>
            <div className="relative mx-auto w-full max-w-sm">
              <div className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] rounded-b-[40px] bg-white ring-8 ring-white">
                <Image src={story.image.src} alt={story.image.alt} fill priority sizes="(min-width: 1024px) 30vw, 80vw" className="object-cover object-top" />
              </div>
              <Heart className="absolute -left-3 bottom-10 h-12 w-12 animate-wiggle text-brand-primary" />
            </div>
          </div>
        </section>

        <section className="py-12 sm:py-16" aria-labelledby="values">
          <p className="eyebrow">What we believe</p>
          <h2 id="values" className="section-title mt-2 max-w-2xl">
            Every child deserves clothing that is as unique as they are
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value) => (
              <li key={value.title} className={`rounded-brand-xl ${value.candy} p-6`}>
                <h3 className="font-heading text-2xl font-semibold">{value.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-brand-muted-ink">{value.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-6 rounded-brand-xl bg-brand-ink p-6 text-white sm:p-10 lg:grid-cols-[1.4fr_1fr]" aria-labelledby="visit">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-coral">Where to find us</p>
            <h2 id="visit" className="mt-2 font-heading text-3xl font-semibold text-white sm:text-4xl">
              Based in Abu Dhabi, delivering across the UAE
            </h2>
            <p className="mt-3 max-w-lg text-white/75">
              Little Cherries is based in Mohamed Bin Zayed City, Abu Dhabi, dressing little ones aged 2 to 8 in soft, playful cotton.
            </p>
            <Link href="/products" className="btn-pill-light mt-6 gap-2 px-6 py-3.5 font-extrabold">
              Shop the collection <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <address className="space-y-3 not-italic">
            {contact.addressLocality && (
              <p className="flex items-start gap-3 rounded-brand-lg bg-white/10 p-4">
                <MapPin className="mt-0.5 h-5 w-5 flex-shrink-0 text-brand-coral" aria-hidden="true" />
                <span>{[contact.streetAddress, contact.addressLocality, "United Arab Emirates"].filter(Boolean).join(", ")}</span>
              </p>
            )}
            {contact.phone && (
              <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 rounded-brand-lg bg-white/10 p-4 hover:bg-white/15">
                <Phone className="h-5 w-5 text-brand-coral" aria-hidden="true" /> {contact.phone}
              </a>
            )}
            {contact.whatsapp && (
              <a href={whatsappHref(contact.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-brand-lg bg-white/10 p-4 hover:bg-white/15">
                <MessageCircle className="h-5 w-5 text-brand-coral" aria-hidden="true" /> Chat with us on WhatsApp
              </a>
            )}
          </address>
        </section>
      </div>
    </>
  );
}
