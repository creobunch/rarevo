import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { MessageCircle, Ruler } from "lucide-react";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/seo/structured-data";
import { Squiggle } from "@/components/storefront/kids/Doodles";

export const metadata: Metadata = {
  title: "Kids size guide: ages 2 to 8",
  description:
    "Find the right Little Cherries size for your child. Our dresses, T-shirts and sets come in sizes 2-3Y, 3-4Y, 4-5Y, 5-6Y and 7-8Y, with typical heights for each age.",
  alternates: { canonical: canonicalUrl("/size-guide") },
};

/**
 * Typical child heights for each age band (approximate, based on common
 * growth references). Garment measurements per style are not published yet,
 * so the page says so and offers help instead of inventing numbers.
 */
const SIZES = [
  { size: "2-3Y", age: "2 to 3 years", height: "86–98 cm", candy: "bg-candy-blush" },
  { size: "3-4Y", age: "3 to 4 years", height: "95–104 cm", candy: "bg-candy-butter" },
  { size: "4-5Y", age: "4 to 5 years", height: "102–110 cm", candy: "bg-candy-mint" },
  { size: "5-6Y", age: "5 to 6 years", height: "108–116 cm", candy: "bg-candy-sky" },
  { size: "7-8Y", age: "7 to 8 years", height: "120–128 cm", candy: "bg-candy-lilac" },
];

const TIPS = [
  {
    question: "My child is between two sizes. Which should I choose?",
    answer: "Choose the larger size. Our cotton pieces have a comfortable, easy fit, and the bigger size leaves room to grow.",
  },
  {
    question: "Should I go by age or by height?",
    answer: "Height is the better guide. Children of the same age vary a lot, so match your child's height to the table first, then check the age.",
  },
  {
    question: "Is there a 6-7Y size?",
    answer: "Our styles come in 2-3Y, 3-4Y, 4-5Y, 5-6Y and 7-8Y. For a child aged 6 to 7, we usually suggest 7-8Y for room to grow; message us with their height and we'll confirm.",
  },
];

export default function SizeGuidePage() {
  const { whatsapp } = getStoreContact();
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Size guide", path: "/size-guide" }]),
          faqJsonLd(TIPS),
        ]}
      />
      <div className="store-container max-w-5xl py-8 sm:py-12">
        <p className="eyebrow flex items-center gap-2">
          <Ruler className="h-4 w-4" aria-hidden="true" /> Size guide
        </p>
        <h1 className="mt-3 font-heading text-4xl font-semibold leading-tight sm:text-5xl">
          Find their{" "}
          <span className="relative inline-block text-brand-primary">
            perfect fit
            <Squiggle className="absolute -bottom-2 left-0 h-3 w-full text-brand-primary" />
          </span>
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-brand-muted-ink">
          Every Little Cherries style comes in five sizes. Measure your child&apos;s height without shoes and match it to the table below.
        </p>

        <div className="mt-8 overflow-hidden rounded-brand-xl bg-white ring-1 ring-brand-border">
          <table className="w-full text-left">
            <caption className="sr-only">Little Cherries sizes with typical age and height</caption>
            <thead className="bg-brand-ink text-sm text-white">
              <tr>
                <th scope="col" className="px-5 py-4 font-extrabold">Size</th>
                <th scope="col" className="px-5 py-4 font-extrabold">Age</th>
                <th scope="col" className="px-5 py-4 font-extrabold">Typical height</th>
                <th scope="col" className="hidden px-5 py-4 sm:table-cell"><span className="sr-only">Shop</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {SIZES.map((row) => (
                <tr key={row.size}>
                  <th scope="row" className="px-5 py-4">
                    <span className={`inline-flex rounded-full ${row.candy} px-3.5 py-1.5 font-heading text-lg font-semibold`}>{row.size}</span>
                  </th>
                  <td className="px-5 py-4 text-[15px]">{row.age}</td>
                  <td className="px-5 py-4 text-[15px] font-bold">{row.height}</td>
                  <td className="hidden px-5 py-4 text-right sm:table-cell">
                    <Link href={`/products?size=${row.size}`} className="text-sm font-extrabold text-brand-primary hover:underline">
                      Shop {row.size}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-brand-faint-ink">
          Heights are typical ranges for each age, given as a guide. Fit can vary slightly between styles.
        </p>

        <section className="mt-12" aria-labelledby="fit-tips">
          <h2 id="fit-tips" className="section-title">Fit tips</h2>
          <dl className="mt-6 grid gap-4 md:grid-cols-3">
            {TIPS.map((tip) => (
              <div key={tip.question} className="rounded-brand-xl bg-white p-6 ring-1 ring-brand-border">
                <dt className="font-extrabold text-brand-ink">{tip.question}</dt>
                <dd className="mt-2 text-[15px] leading-relaxed text-brand-muted-ink">{tip.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        {whatsapp && (
          <a
            href={whatsappHref(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-action mt-10 bg-brand-leaf-deep px-6 py-4 font-extrabold text-white hover:bg-brand-ink"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> Ask us about sizing on WhatsApp
          </a>
        )}
      </div>
    </>
  );
}
