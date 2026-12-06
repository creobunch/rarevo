import React from "react";
import type { Metadata } from "next";
import { Mail, MessageCircle, Phone, Building2, Receipt } from "lucide-react";
import { getStoreDisplayName } from "@/lib/config/store.config";
import { canonicalUrl, getStoreContact, whatsappHref } from "@/lib/seo/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { EnquiryForm } from "@/components/storefront/EnquiryForm";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Questions about a piece, an order or a delivery? Message ${getStoreDisplayName()} on WhatsApp or email, or book a private showroom visit.`,
  alternates: { canonical: canonicalUrl("/contact") },
};

interface Channel {
  icon: typeof Mail;
  title: string;
  body: string;
  href: string;
  label: string;
  external?: boolean;
}

/**
 * Contact page. Every channel shown comes from the deployment's
 * configuration; an unset channel is simply not listed.
 */
export default function ContactPage() {
  const contact = getStoreContact();
  const channels: Channel[] = [];
  if (contact.whatsapp) {
    channels.push({
      icon: MessageCircle,
      title: "WhatsApp",
      body: "Fastest for help choosing a piece, a size or a finish, or a question about your order.",
      href: whatsappHref(contact.whatsapp),
      label: "Chat with us",
      external: true,
    });
  }
  if (contact.email) {
    channels.push({
      icon: Mail,
      title: "Customer care",
      body: "Orders, deliveries, returns and product questions.",
      href: `mailto:${contact.email}`,
      label: contact.email,
    });
  }
  if (contact.salesEmail && contact.salesEmail !== contact.email) {
    channels.push({
      icon: Building2,
      title: "Projects & bulk orders",
      body: "Interior designers, architects, offices and hospitality projects.",
      href: `mailto:${contact.salesEmail}`,
      label: contact.salesEmail,
    });
  }
  if (contact.accountsEmail && contact.accountsEmail !== contact.email) {
    channels.push({
      icon: Receipt,
      title: "Accounts",
      body: "Invoices, payments and refunds.",
      href: `mailto:${contact.accountsEmail}`,
      label: contact.accountsEmail,
    });
  }
  if (contact.phone) {
    channels.push({
      icon: Phone,
      title: "Phone",
      body: "Talk to the team.",
      href: `tel:${contact.phone.replace(/\s/g, "")}`,
      label: contact.phone,
    });
  }

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact us", path: "/contact" },
        ])}
      />
      <div className="store-container py-10 sm:py-16">
        <div className="mx-auto mb-10 max-w-xl text-center sm:mb-14">
          <h1 className="font-heading text-4xl font-medium text-brand-ink sm:text-5xl">Contact us</h1>
          <p className="mt-3 text-sm text-brand-muted-ink sm:text-base">
            Questions about a piece, an order or a delivery? Reach us on any channel below, send a message, or{" "}
            <a href="/visit" className="font-medium text-brand-primary underline-offset-4 hover:underline">
              book a private showroom visit
            </a>
            .
          </p>
        </div>

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <ul className="space-y-3 lg:col-span-5">
            {channels.map((channel) => (
              <li key={channel.title}>
                <a
                  href={channel.href}
                  {...(channel.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="flex items-start gap-4 rounded-brand-xl border border-brand-border bg-brand-surface p-5 transition-colors hover:border-brand-primary"
                >
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-primary">
                    <channel.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-medium text-brand-ink">{channel.title}</span>
                    <span className="block text-sm text-brand-muted-ink">{channel.body}</span>
                    <span className="mt-1 block break-all text-sm font-medium text-brand-primary">{channel.label}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className="rounded-brand-xl border border-brand-border bg-brand-surface p-5 sm:p-8 lg:col-span-7">
            <h2 className="mb-5 font-heading text-xl font-medium text-brand-ink">Send us a message</h2>
            <EnquiryForm type="contact" messagePlaceholder="Order number, product or question" />
          </div>
        </div>
      </div>
    </>
  );
}
