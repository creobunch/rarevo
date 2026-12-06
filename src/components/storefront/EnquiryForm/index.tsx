"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EnquiryType } from "@/types/database";

export interface EnquiryFormProps {
  type: EnquiryType;
  /** Ties the enquiry to a catalog product; its name is then shown, not asked. */
  productId?: string;
  productName?: string;
  /** Ask which product the shopper is after (product requests). */
  askProductName?: boolean;
  askCompany?: boolean;
  askQuantity?: boolean;
  messageLabel?: string;
  messagePlaceholder?: string;
  submitLabel?: string;
  successTitle?: string;
  successText?: string;
  /** Pre-fill, e.g. from a search that found nothing. */
  defaultProductName?: string;
  defaultMessage?: string;
  /** Pre-fill for a signed-in customer. */
  defaultName?: string;
  defaultEmail?: string;
}

const textareaClass =
  "block w-full rounded-brand border border-brand-border-strong bg-white p-3 text-sm text-brand-ink placeholder-brand-faint-ink hover:border-brand-ink focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary";

/**
 * One form for every customer enquiry: contact, "can you get this product",
 * out-of-stock and wholesale. Each posts to /api/enquiries and lands in the
 * admin Enquiries inbox, with an email to staff.
 */
export function EnquiryForm({
  type,
  productId,
  productName,
  askProductName = false,
  askCompany = false,
  askQuantity = false,
  messageLabel = "Message",
  messagePlaceholder = "How can we help?",
  submitLabel = "Send message",
  successTitle = "Message sent",
  successText = "Thank you. Our team will get back to you soon.",
  defaultProductName = "",
  defaultMessage,
  defaultName,
  defaultEmail,
}: EnquiryFormProps) {
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim() || undefined;
    setStatus("saving");
    setError("");
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          productId,
          name: value("name"),
          email: value("email"),
          phone: value("phone"),
          company: value("company"),
          productName: value("productName"),
          quantity: value("quantity"),
          message: value("message"),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        setError(payload?.error?.message || "Could not send your message. Please try again.");
        setStatus("idle");
        return;
      }
      setStatus("done");
    } catch {
      setError("Network problem. Please try again.");
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <div role="status" className="space-y-2 rounded-brand-xl border border-brand-border bg-brand-subtle p-6 text-center">
        <CheckCircle2 className="mx-auto h-8 w-8 text-brand-success" aria-hidden="true" />
        <p className="font-medium text-brand-ink">{successTitle}</p>
        <p className="text-sm text-brand-muted-ink">{successText}</p>
      </div>
    );
  }

  const id = (name: string) => `enquiry-${type}-${name}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {productName && (
        <p className="rounded-brand bg-brand-subtle px-3 py-2 text-sm text-brand-ink">
          About: <span className="font-medium">{productName}</span>
        </p>
      )}
      {askProductName && (
        <Input
          id={id("product")}
          name="productName"
          label="Product you are looking for"
          placeholder="Brand and product name"
          defaultValue={defaultProductName}
          required
          maxLength={255}
        />
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input id={id("name")} name="name" label="Your name" autoComplete="name" required maxLength={120} defaultValue={defaultName} />
        <Input
          id={id("email")}
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          defaultValue={defaultEmail}
        />
        <Input
          id={id("phone")}
          name="phone"
          type="tel"
          label="Phone / WhatsApp (optional)"
          autoComplete="tel"
          inputMode="tel"
          maxLength={40}
        />
        {askCompany && <Input id={id("company")} name="company" label="Company" autoComplete="organization" maxLength={160} />}
        {askQuantity && (
          <Input id={id("quantity")} name="quantity" type="number" min={1} label="Quantity (approx.)" inputMode="numeric" />
        )}
      </div>
      <div className="space-y-1.5">
        <label htmlFor={id("message")} className="block text-xs font-semibold uppercase tracking-wider text-brand-muted-ink">
          {messageLabel}
        </label>
        <textarea
          id={id("message")}
          name="message"
          rows={4}
          maxLength={4000}
          required={type === "contact" || type === "wholesale"}
          defaultValue={defaultMessage}
          placeholder={messagePlaceholder}
          className={textareaClass}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-brand-danger">
          {error}
        </p>
      )}
      <Button type="submit" isLoading={status === "saving"} className="w-full gap-2 sm:w-auto">
        <Send className="h-4 w-4" aria-hidden="true" /> {submitLabel}
      </Button>
    </form>
  );
}
