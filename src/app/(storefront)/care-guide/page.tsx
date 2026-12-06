import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Droplets, Sofa, Sun, TreePine, Wind } from "lucide-react";
import { canonicalUrl } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/structured-data";

export const metadata: Metadata = {
  title: "Furniture care guide",
  description:
    "How to care for solid timber, upholstery, leather, marble and metal furniture so it looks beautiful for years: general guidance from Rarevo.",
  alternates: { canonical: canonicalUrl("/care-guide") },
};

/**
 * General care guidance, true of furniture in general. Each piece's own care
 * notes on its product page take precedence over anything here.
 */
const SECTIONS = [
  {
    icon: TreePine,
    title: "Solid timber",
    points: [
      "Dust often with a soft, dry cloth, following the grain.",
      "Wipe spills straight away and use coasters and mats under hot or wet things.",
      "Keep timber away from direct sunlight, radiators and air-conditioning vents, which dry and fade it.",
      "Re-oil or wax oiled finishes when they start to look dry; ask us which product suits your piece.",
    ],
  },
  {
    icon: Sofa,
    title: "Upholstery",
    points: [
      "Vacuum gently with an upholstery brush every week or two.",
      "Turn and plump loose cushions regularly so they wear evenly.",
      "Blot spills with a clean, dry cloth; never rub. Test any cleaner on a hidden area first.",
      "For deep stains or delicate fabrics such as velvet and bouclé, use a professional upholstery cleaner.",
    ],
  },
  {
    icon: Droplets,
    title: "Leather",
    points: [
      "Dust with a dry cloth and wipe with one barely damp with clean water.",
      "Condition the leather a few times a year with a conditioner made for it.",
      "Keep it out of direct sunlight and away from heat, which dry and crack leather.",
    ],
  },
  {
    icon: Wind,
    title: "Marble and stone",
    points: [
      "Wipe with a soft cloth and mild, pH-neutral soap; avoid acids such as lemon and vinegar.",
      "Use coasters: marble is porous and marks easily from wine, coffee and oil.",
      "Ask about resealing natural stone from time to time to keep it protected.",
    ],
  },
  {
    icon: Sun,
    title: "Climate and placement",
    points: [
      "Kerala's humidity moves timber a little through the year; leave a small gap between furniture and walls for air.",
      "Lift furniture when moving it rather than dragging, to protect joints and legs.",
      "Use felt pads under legs on tiled and stone floors.",
    ],
  },
];

const FAQ = [
  {
    question: "Which care instructions apply to my piece?",
    answer: "The care notes on each product page apply to that piece. This guide gives general advice; if in doubt, contact us before using any cleaner or oil.",
  },
  {
    question: "Can Rarevo help with cleaning or restoring a piece?",
    answer: "Contact us with a photo of the piece and the problem, and we will advise you on the best next step.",
  },
];

export default function CareGuidePage() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Furniture care guide", path: "/care-guide" },
          ]),
          faqJsonLd(FAQ),
        ]}
      />
      <div className="store-container py-10 sm:py-16">
        <header className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">Made to last</p>
          <h1 className="mt-4 font-heading text-[40px] font-medium leading-[1.02] text-brand-ink sm:text-[60px]">Furniture care guide</h1>
          <p className="mt-4 text-base leading-relaxed text-brand-muted-ink">
            A little care keeps good furniture beautiful for years. Here is general guidance by material; the care notes on
            each product page apply to that piece.
          </p>
        </header>

        <div className="mx-auto mt-12 grid max-w-5xl gap-5 sm:mt-16 md:grid-cols-2">
          {SECTIONS.map(({ icon: Icon, title, points }) => (
            <section key={title} className="rounded-brand-xl border border-brand-border bg-brand-surface p-6 sm:p-8" aria-labelledby={`care-${title}`}>
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-tint text-brand-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h2 id={`care-${title}`} className="mt-4 font-heading text-3xl font-medium text-brand-ink">
                {title}
              </h2>
              <ul className="mt-4 space-y-2.5">
                {points.map((point) => (
                  <li key={point} className="flex gap-3 text-[15px] leading-relaxed text-brand-muted-ink">
                    <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-brand-accent" />
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <section className="flex flex-col justify-between rounded-brand-xl bg-brand-900 p-6 text-white sm:p-8">
            <div>
              <h2 className="font-heading text-3xl font-medium text-white">Not sure what to use?</h2>
              {FAQ.map((item) => (
                <div key={item.question} className="mt-4">
                  <p className="font-medium">{item.question}</p>
                  <p className="mt-1 text-sm leading-relaxed text-white/75">{item.answer}</p>
                </div>
              ))}
            </div>
            <Link href="/contact" className="btn-pill-light mt-6 w-fit px-6 py-3.5">
              Ask our team
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
