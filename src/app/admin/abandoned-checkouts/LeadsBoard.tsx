"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock, Download, Mail, MapPin, MessageCircle, Phone, ShoppingBag, StickyNote } from "lucide-react";
import type { CheckoutLead, CheckoutLeadStatus } from "@/types/database";
import { formatPrice } from "@/lib/config/store.config";
import { ProductImage } from "@/components/storefront/ProductImage";
import { Badge } from "@/components/ui/badge";

const FILTERS: Array<{ key: CheckoutLeadStatus | "all"; label: string }> = [
  { key: "open", label: "To follow up" },
  { key: "contacted", label: "Contacted" },
  { key: "converted", label: "Ordered" },
  { key: "dismissed", label: "Dismissed" },
  { key: "all", label: "Everything" },
];

const STATUS_LABEL: Record<CheckoutLeadStatus, string> = {
  open: "To follow up",
  contacted: "Contacted",
  converted: "Ordered",
  dismissed: "Dismissed",
};

const STATUS_TONE: Record<CheckoutLeadStatus, "warning" | "default" | "success" | "danger"> = {
  open: "warning",
  contacted: "default",
  converted: "success",
  dismissed: "danger",
};

/** Someone who typed a minute ago may still be paying; don't call them yet. */
const STILL_ACTIVE_MS = 20 * 60 * 1000;

function timeAgo(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

/** A dialable international number: local "050…" becomes "+97150…". */
function internationalNumber(raw: string, dialCode: string): string {
  const trimmed = raw.trim();
  let digits = trimmed.replace(/[^\d]/g, "");
  if (trimmed.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  const code = dialCode.replace(/[^\d]/g, "");
  if (digits.startsWith(code)) return digits;
  if (digits.startsWith("0")) digits = digits.slice(1);
  return `${code}${digits}`;
}

export function LeadsBoard({
  leads,
  filter,
  loadError,
  storeName,
  defaultDialCode,
  dialCodes,
}: {
  leads: CheckoutLead[];
  filter: CheckoutLeadStatus | "all";
  loadError: string | null;
  storeName: string;
  defaultDialCode: string;
  dialCodes: Record<string, string>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(loadError);
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter((lead) =>
      [lead.name, lead.email, lead.phone, lead.address?.city, lead.address?.address_1, lead.address?.state]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [leads, query]);

  const potential = visible.reduce((sum, lead) => sum + (lead.status === "converted" ? 0 : lead.cart_total), 0);
  const currency = visible.find((lead) => lead.currency)?.currency ?? undefined;

  const patch = async (id: string, body: Record<string, unknown>) => {
    setError(null);
    const res = await fetch(`/api/admin/checkout-leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      setError("Could not save the change. Please try again.");
      return false;
    }
    startTransition(() => router.refresh());
    return true;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <span className="text-xs uppercase font-bold tracking-widest text-emerald-600">Sales recovery</span>
        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900">Abandoned Checkouts</h1>
        <p className="text-xs text-slate-500 max-w-2xl">
          Shoppers who started checkout but didn&apos;t finish. Their details are saved as they type, even if they only
          entered a name and phone number. Call or WhatsApp them, then mark the outcome.
        </p>
      </div>
        {/* A file download, not a page: a plain link is correct here. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/api/admin/checkout-leads/export"
          className="inline-flex items-center gap-2 self-start rounded-brand border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-slate-500 sm:self-auto"
        >
          <Download className="h-4 w-4" /> Export to Excel
        </a>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex flex-wrap gap-2" aria-label="Filter">
          {FILTERS.map((f) => (
            <Link
              key={f.key}
              href={`/admin/abandoned-checkouts?status=${f.key}`}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                filter === f.key
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:border-slate-400"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </nav>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, phone, email, area…"
          className="w-full lg:w-72 rounded-brand border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-400 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-brand-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Shown</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{visible.length}</p>
        </div>
        <div className="rounded-brand-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Bag value to recover</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{formatPrice(potential, currency)}</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-brand border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="rounded-brand-xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          Nothing here right now.
        </div>
      ) : (
        <div className={`grid grid-cols-1 xl:grid-cols-2 gap-4 ${isPending ? "opacity-70" : ""}`}>
          {visible.map((lead) => (
            <LeadCard
              key={lead.id}
              lead={lead}
              storeName={storeName}
              dialCode={(lead.address?.country && dialCodes[lead.address.country]) || defaultDialCode}
              onPatch={patch}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function LeadCard({
  lead,
  storeName,
  dialCode,
  onPatch,
}: {
  lead: CheckoutLead;
  storeName: string;
  dialCode: string;
  onPatch: (id: string, body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [notes, setNotes] = useState(lead.admin_notes ?? "");
  const [savedNotes, setSavedNotes] = useState(lead.admin_notes ?? "");
  const stillActive = lead.status === "open" && Date.now() - new Date(lead.updated_at).getTime() < STILL_ACTIVE_MS;
  const phone = lead.phone ? internationalNumber(lead.phone, dialCode) : null;
  const firstName = (lead.name ?? "").split(" ")[0];
  const itemList = lead.items.map((item) => item.name).slice(0, 3).join(", ");
  const whatsappText = `Hi${firstName ? ` ${firstName}` : ""}, this is ${storeName}. We noticed you were checking out${
    itemList ? ` ${itemList}` : ""
  } but the order wasn't completed. Can we help you finish it or answer any questions about sizes or delivery?`;
  const address = [lead.address?.address_1, lead.address?.address_2, lead.address?.city, lead.address?.state, lead.address?.country]
    .filter(Boolean)
    .join(", ");

  return (
    <article className="rounded-brand-xl border border-slate-200 bg-white shadow-subtle overflow-hidden flex flex-col">
      <header className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 p-4">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-slate-900 break-words">{lead.name || "No name yet"}</h2>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
            <Clock className="h-3 w-3" /> Last active {timeAgo(lead.updated_at)}
            {stillActive && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">may still be checking out</span>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={STATUS_TONE[lead.status]} size="sm">{STATUS_LABEL[lead.status]}</Badge>
          {lead.cart_total > 0 && (
            <span className="text-sm font-bold text-slate-900">{formatPrice(lead.cart_total, lead.currency ?? undefined)}</span>
          )}
        </div>
      </header>

      <div className="grid gap-4 p-4 sm:grid-cols-2">
        <dl className="space-y-2 text-xs">
          {lead.phone && (
            <div className="flex items-start gap-2">
              <Phone className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
              <dd className="font-semibold text-slate-800 break-all">{lead.phone}</dd>
            </div>
          )}
          {lead.email && (
            <div className="flex items-start gap-2">
              <Mail className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
              <dd className="text-slate-700 break-all">{lead.email}</dd>
            </div>
          )}
          {address && (
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
              <dd className="text-slate-700">{address}</dd>
            </div>
          )}
          {lead.order_number && (
            <p className="text-slate-600">
              Became order <span className="font-bold text-slate-900">#{lead.order_number}</span>
            </p>
          )}
        </dl>

        <ul className="space-y-2">
          {lead.items.length === 0 && <li className="text-xs text-slate-400">Bag contents not recorded</li>}
          {lead.items.map((item, i) => (
            <li key={`${item.productId}-${item.variantId ?? i}`} className="flex items-center gap-2">
              <span className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded border border-slate-100 bg-slate-50">
                <ProductImage src={item.image ?? null} seed={item.name} alt="" sizes="40px" compact className="object-cover" />
              </span>
              <span className="min-w-0 flex-1 text-[11px] leading-tight">
                <span className="block font-semibold text-slate-800 line-clamp-2">{item.name}</span>
                <span className="text-slate-500">
                  {item.attributes && Object.values(item.attributes).length ? `${Object.values(item.attributes).join(", ")} · ` : ""}
                  Qty {item.quantity}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-auto space-y-3 border-t border-slate-100 bg-slate-50/60 p-4">
        <div className="flex flex-wrap gap-2">
          {phone && (
            <a
              href={`https://wa.me/${phone}?text=${encodeURIComponent(whatsappText)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-2 text-xs font-bold text-white hover:brightness-95"
            >
              <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
            </a>
          )}
          {phone && (
            <a href={`tel:+${phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-slate-500">
              <Phone className="h-3.5 w-3.5" /> Call
            </a>
          )}
          {lead.email && (
            <a
              href={`mailto:${lead.email}?subject=${encodeURIComponent(`Your ${storeName} order`)}&body=${encodeURIComponent(whatsappText)}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-slate-500"
            >
              <Mail className="h-3.5 w-3.5" /> Email
            </a>
          )}
          <select
            aria-label="Status"
            value={lead.status}
            onChange={(e) => void onPatch(lead.id, { status: e.target.value })}
            className="ml-auto rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
          >
            {(Object.keys(STATUS_LABEL) as CheckoutLeadStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-slate-600">
            <StickyNote className="h-3 w-3" /> Notes
          </span>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            onBlur={async () => {
              if (notes === savedNotes) return;
              if (await onPatch(lead.id, { adminNotes: notes })) setSavedNotes(notes);
            }}
            placeholder="e.g. Called, wants size 4-5Y, will order tonight"
            className="w-full rounded-brand border border-slate-200 bg-white px-3 py-2 text-xs focus:border-slate-400 focus:outline-none"
          />
        </label>
      </div>
    </article>
  );
}
