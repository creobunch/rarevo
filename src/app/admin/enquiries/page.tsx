"use client";

import { Select } from "@/components/ui/select";
import React, { useCallback, useEffect, useState } from "react";
import { CalendarDays, Inbox, Mail, Phone } from "lucide-react";
import type { Enquiry, EnquiryStatus, EnquiryType } from "@/types/database";
import { Badge } from "@/components/ui/badge";

const FILTERS: Array<{ key: "all" | EnquiryStatus; label: string }> = [
  { key: "new", label: "New" },
  { key: "in_progress", label: "In progress" },
  { key: "closed", label: "Closed" },
  { key: "all", label: "Everything" },
];

const TYPE_LABEL: Record<EnquiryType, string> = {
  contact: "Contact",
  product_request: "Product request",
  stock: "Out of stock",
  wholesale: "Wholesale",
  visit: "Showroom visit",
  membership: "VIP membership",
};

/** Customer enquiries from the storefront forms, worked as one inbox. */
export default function AdminEnquiriesPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [filter, setFilter] = useState<"all" | EnquiryStatus>("new");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/enquiries${filter === "all" ? "" : `?status=${filter}`}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) setEnquiries(data.data || []);
      else setError(data.error?.message || "Could not load enquiries.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setIsLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    setIsLoading(true);
    void load();
  }, [load]);

  const setStatus = async (id: string, status: EnquiryStatus) => {
    const res = await fetch(`/api/admin/enquiries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) void load();
    else setError("Could not update the enquiry.");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Enquiries &amp; Visits</h1>
        <p className="text-sm text-slate-500">
          Showroom visit requests, VIP membership requests, contact messages and product enquiries from the storefront.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium ${
              filter === f.key ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : enquiries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          <Inbox className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          Nothing here.
        </div>
      ) : (
        <ul className="space-y-3">
          {enquiries.map((e) => (
            <li key={e.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge>{TYPE_LABEL[e.type]}</Badge>
                    <span className="font-semibold text-slate-900">{e.name}</span>
                    {e.company && <span className="text-sm text-slate-500">· {e.company}</span>}
                  </div>
                  <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                    <a href={`mailto:${e.email}`} className="inline-flex items-center gap-1 hover:underline">
                      <Mail className="h-3.5 w-3.5" /> {e.email}
                    </a>
                    {e.phone && (
                      <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:underline">
                        <Phone className="h-3.5 w-3.5" /> {e.phone}
                      </a>
                    )}
                  </div>
                  {(e.product_name || e.quantity) && (
                    <p className="text-sm text-slate-700">
                      {e.product_name}
                      {e.quantity ? ` · quantity ${e.quantity}` : ""}
                    </p>
                  )}
                  {e.type === "visit" && e.visit_date && (
                    <p className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 text-sm font-medium text-emerald-800">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {new Date(`${e.visit_date}T00:00:00`).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                      {e.visit_time ? ` · ${e.visit_time}` : ""}
                    </p>
                  )}
                  {e.type === "membership" && (
                    <p className="text-sm text-slate-600">
                      To grant membership, find the customer in{" "}
                      <a href={`/admin/members?search=${encodeURIComponent(e.email)}`} className="font-medium text-emerald-700 underline">
                        VIP Members
                      </a>
                      .
                    </p>
                  )}
                  {e.message && <p className="whitespace-pre-line text-sm text-slate-600">{e.message}</p>}
                  <p className="text-xs text-slate-400">{new Date(e.created_at).toLocaleString()}</p>
                </div>
                <Select
                  aria-label="Status"
                  value={e.status}
                  onChange={(event) => void setStatus(e.id, event.target.value as EnquiryStatus)}
                  className="rounded-md border border-slate-200 px-2 py-1 text-sm"
                >
                  <option value="new">New</option>
                  <option value="in_progress">In progress</option>
                  <option value="closed">Closed</option>
                </Select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
