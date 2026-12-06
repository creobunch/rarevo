"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BadgePercent, CalendarClock, Percent, Save, Search, Tag, XCircle } from "lucide-react";
import type { Category, Product } from "@/types/database";
import { formatPrice, getCurrencyLabel } from "@/lib/config/store.config";
import { buildCategoryTree, flattenCategoryTree, withDescendantIds } from "@/lib/catalog/categories";

type Edit = { price: string; compare_at_price: string };

/** A datetime-local value ("2026-12-20T09:00") as an ISO string in the admin's own time zone. */
function toIso(local: string): string | null {
  if (!local) return null;
  const date = new Date(local);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function offerState(product: Product): { label: string; tone: "live" | "scheduled" | "ended" } | null {
  if (product.sale_price == null) return null;
  const now = Date.now();
  const starts = product.sale_starts_at ? new Date(product.sale_starts_at).getTime() : null;
  const ends = product.sale_ends_at ? new Date(product.sale_ends_at).getTime() : null;
  if (ends !== null && ends <= now) return { label: "Offer ended", tone: "ended" };
  if (starts !== null && starts > now) return { label: `Starts ${new Date(starts).toLocaleString()}`, tone: "scheduled" };
  return { label: ends ? `On offer until ${new Date(ends).toLocaleString()}` : "On offer", tone: "live" };
}

/**
 * Admin > Offers & Prices.
 *
 * Edit prices in place, move a selection's prices by a percentage, or run a
 * timed offer that switches itself on and off. Offers write a sale price with
 * a window and never touch the regular price, so ending one simply shows the
 * regular price again. Sizes move with their product. Every change is in
 * Change History and can be undone there.
 */
export default function AdminPricingPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [edits, setEdits] = useState<Record<string, Edit>>({});

  const [adjustPercent, setAdjustPercent] = useState("");
  const [offerPercent, setOfferPercent] = useState("10");
  const [offerStart, setOfferStart] = useState("");
  const [offerEnd, setOfferEnd] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/pricing", { cache: "no-store" });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message || "Could not load products.");
      setProducts(data.data.products || []);
      setCategories(data.data.categories || []);
    } catch (err) {
      setMessage({ tone: "error", text: (err as Error).message });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const flatCategories = useMemo(() => flattenCategoryTree(buildCategoryTree(categories)), [categories]);

  const visible = useMemo(() => {
    const inCategory = categoryId ? new Set(withDescendantIds([categoryId], categories)) : null;
    const term = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (!inCategory || (p.category_id && inCategory.has(p.category_id))) &&
        (!term || p.name.toLowerCase().includes(term) || p.sku.toLowerCase().includes(term)) &&
        (!onlyOffers || p.sale_price != null)
    );
  }, [products, categories, categoryId, search, onlyOffers]);

  const allVisibleSelected = visible.length > 0 && visible.every((p) => selected.has(p.id));
  const toggleAll = () =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) visible.forEach((p) => next.delete(p.id));
      else visible.forEach((p) => next.add(p.id));
      return next;
    });
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const editFor = (p: Product): Edit =>
    edits[p.id] ?? { price: String(p.price), compare_at_price: p.compare_at_price != null ? String(p.compare_at_price) : "" };
  const changedEdits = Object.entries(edits).filter(([id, e]) => {
    const p = products.find((x) => x.id === id);
    if (!p) return false;
    return Number(e.price) !== Number(p.price) || (e.compare_at_price === "" ? null : Number(e.compare_at_price)) !== (p.compare_at_price ?? null);
  });

  const run = async (body: Record<string, unknown>, done: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message || "Could not save.");
      setMessage({ tone: "ok", text: `${done} (${data.data.affected} products). You can undo this in Change History.` });
      setEdits({});
      await load();
    } catch (err) {
      setMessage({ tone: "error", text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const ids = [...selected];
  const currency = getCurrencyLabel();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <BadgePercent className="h-6 w-6 text-emerald-700" /> Offers &amp; Prices
        </h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">
          Edit prices, change a selection by a percentage, or run a timed offer. An offer shows the regular price struck
          through and switches itself off at its end time; sizes move with their product. Every change can be undone in
          Change History.
        </p>
      </div>

      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`rounded-md p-3 text-sm ${message.tone === "error" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800"}`}
        >
          {message.text}
        </p>
      )}

      {/* Bulk actions on the selection */}
      <section className="grid gap-4 xl:grid-cols-3" aria-label="Actions for selected products">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Percent className="h-4 w-4 text-emerald-700" /> Change prices by %
          </p>
          <p className="mt-1 text-xs text-slate-500">e.g. -10 to lower by 10%, 5 to raise by 5%. Changes the regular price.</p>
          <div className="mt-3 flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              value={adjustPercent}
              onChange={(e) => setAdjustPercent(e.target.value)}
              placeholder="-10"
              aria-label="Percentage change"
              className="h-10 w-24 rounded-md border border-slate-200 px-3 text-sm"
            />
            <button
              type="button"
              disabled={busy || ids.length === 0 || !adjustPercent}
              onClick={() =>
                window.confirm(`Change the regular price of ${ids.length} products by ${adjustPercent}%?`) &&
                void run({ action: "adjust_prices", ids, percent: Number(adjustPercent) }, "Prices changed")
              }
              className="h-10 flex-1 rounded-md bg-slate-900 px-3 text-sm font-medium text-white disabled:opacity-40"
            >
              Apply to {ids.length} selected
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4 xl:col-span-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <CalendarClock className="h-4 w-4 text-emerald-700" /> Timed offer
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Leave the start empty to begin now, and the end empty to run until you end it.
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)] 2xl:grid-cols-[6rem_minmax(0,1fr)_minmax(0,1fr)_auto]">
            <label className="text-xs text-slate-600">
              % off
              <input
                type="number"
                min={1}
                max={90}
                value={offerPercent}
                onChange={(e) => setOfferPercent(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-slate-200 px-3 text-sm"
              />
            </label>
            <label className="min-w-0 text-xs text-slate-600">
              Starts
              <input type="datetime-local" value={offerStart} onChange={(e) => setOfferStart(e.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-md border border-slate-200 px-2 text-sm" />
            </label>
            <label className="min-w-0 text-xs text-slate-600">
              Ends
              <input type="datetime-local" value={offerEnd} onChange={(e) => setOfferEnd(e.target.value)} className="mt-1 h-10 w-full min-w-0 rounded-md border border-slate-200 px-2 text-sm" />
            </label>
            <div className="flex items-end gap-2 sm:col-span-3 2xl:col-span-1">
              <button
                type="button"
                disabled={busy || ids.length === 0 || !offerPercent}
                onClick={() =>
                  void run(
                    { action: "start_offer", ids, percent: Number(offerPercent), starts_at: toIso(offerStart), ends_at: toIso(offerEnd) },
                    "Offer saved"
                  )
                }
                className="h-10 flex-1 whitespace-nowrap rounded-md bg-emerald-700 px-3 text-sm font-medium text-white disabled:opacity-40"
              >
                <Tag className="mr-1 inline h-4 w-4" /> Start offer
              </button>
              <button
                type="button"
                disabled={busy || ids.length === 0}
                onClick={() =>
                  window.confirm(`End the offer on ${ids.length} products?`) && void run({ action: "end_offer", ids }, "Offer ended")
                }
                className="h-10 whitespace-nowrap rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                <XCircle className="mr-1 inline h-4 w-4" /> End offer
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-[14rem] flex-1 sm:max-w-xs">
          <span className="sr-only">Search products</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name or SKU"
            className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </label>
        <select
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-label="Category"
          className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">All categories</option>
          {flatCategories.map((c) => (
            <option key={c.id} value={c.id}>
              {"  ".repeat(c.depth)}
              {c.name}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={onlyOffers} onChange={(e) => setOnlyOffers(e.target.checked)} /> On offer only
        </label>
        <span className="text-sm text-slate-500">
          {visible.length} shown · {selected.size} selected
        </span>
        <button
          type="button"
          disabled={busy || changedEdits.length === 0}
          onClick={() =>
            void run(
              {
                action: "update_prices",
                edits: changedEdits.map(([id, e]) => ({ id, price: e.price, compare_at_price: e.compare_at_price === "" ? null : e.compare_at_price })),
              },
              "Prices saved"
            )
          }
          className="ml-auto inline-flex h-10 items-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-medium text-white disabled:opacity-40"
        >
          <Save className="h-4 w-4" /> Save {changedEdits.length || ""} price {changedEdits.length === 1 ? "edit" : "edits"}
        </button>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          <div className="hidden grid-cols-[2rem_minmax(0,1fr)_9rem_9rem_minmax(9rem,14rem)] gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-500 xl:grid">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} aria-label="Select all shown" />
            <span>Product</span>
            <span>Price ({currency})</span>
            <span>Was ({currency})</span>
            <span>Offer</span>
          </div>
          <label className="flex items-center gap-2 border-b border-slate-100 px-4 py-2 text-sm text-slate-600 xl:hidden">
            <input type="checkbox" checked={allVisibleSelected} onChange={toggleAll} /> Select all shown
          </label>
          <ul className="divide-y divide-slate-100">
            {visible.map((p) => {
              const e = editFor(p);
              const offer = offerState(p);
              const setEdit = (patch: Partial<Edit>) => setEdits((prev) => ({ ...prev, [p.id]: { ...e, ...patch } }));
              return (
                <li key={p.id} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-3 px-4 py-3 xl:grid-cols-[2rem_minmax(0,1fr)_9rem_9rem_minmax(9rem,14rem)] xl:items-center">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.name}`} className="mt-1 xl:mt-0" />
                  <div className="flex min-w-0 items-center gap-3">
                    {p.images?.[0]?.url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0].url} alt="" className="h-10 w-10 flex-shrink-0 rounded object-cover" />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {p.sku}
                        {(p.variants?.length ?? 0) > 1 ? ` · ${p.variants!.length} sizes move with it` : ""}
                        {p.status !== "active" ? ` · ${p.status}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="col-span-2 grid grid-cols-2 gap-2 xl:contents">
                    <label className="text-xs text-slate-500 xl:text-[0px]">
                      <span className="xl:sr-only">Price</span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={e.price}
                        onChange={(ev) => setEdit({ price: ev.target.value })}
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-sm text-slate-900 xl:mt-0"
                      />
                    </label>
                    <label className="text-xs text-slate-500 xl:text-[0px]">
                      <span className="xl:sr-only">Was price</span>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={e.compare_at_price}
                        placeholder="—"
                        onChange={(ev) => setEdit({ compare_at_price: ev.target.value })}
                        className="mt-1 h-9 w-full rounded-md border border-slate-200 px-2 text-sm text-slate-900 xl:mt-0"
                      />
                    </label>
                  </div>
                  <div className="col-span-2 text-xs xl:col-span-1">
                    {offer ? (
                      <span
                        className={`inline-flex flex-wrap items-center gap-1 rounded-md px-2 py-1 ${
                          offer.tone === "live" ? "bg-emerald-50 text-emerald-800" : offer.tone === "scheduled" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <strong>{formatPrice(Number(p.sale_price))}</strong> {offer.label}
                      </span>
                    ) : (
                      <span className="text-slate-400">No offer</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
          {visible.length === 0 && <p className="p-8 text-center text-sm text-slate-500">No products match.</p>}
        </div>
      )}
    </div>
  );
}
