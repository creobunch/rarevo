"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Crown, Mail, Phone, Search, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Member {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  is_vip: boolean;
  created_at: string;
}

/**
 * Admin > VIP Members: every customer account, VIPs first. Staff grant VIP
 * membership here; a VIP can then buy the members' collection (products
 * tagged "members-only"). Membership requests arrive in Enquiries.
 */
export default function AdminMembersPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}>
      <MembersBoard />
    </Suspense>
  );
}

function MembersBoard() {
  const params = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");
  const [query, setQuery] = useState(params.get("search") ?? "");
  const [vipOnly, setVipOnly] = useState(false);
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (query) qs.set("search", query);
      if (vipOnly) qs.set("vip", "1");
      const res = await fetch(`/api/admin/members?${qs}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) setMembers(data.data || []);
      else setError(data.error?.message || "Could not load customers.");
    } catch {
      setError("Could not reach the server.");
    } finally {
      setIsLoading(false);
    }
  }, [query, vipOnly]);

  useEffect(() => {
    setIsLoading(true);
    void load();
  }, [load]);

  const toggleVip = async (member: Member) => {
    setBusyId(member.id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isVip: !member.is_vip }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error?.message || "Could not update membership.");
      setMembers((list) => list.map((m) => (m.id === member.id ? { ...m, is_vip: !member.is_vip } : m)));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const vipCount = members.filter((m) => m.is_vip).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Crown className="h-6 w-6 text-emerald-700" /> VIP Members
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Grant VIP membership to a customer account. VIP members can buy the members&apos; collection: products
          tagged <code className="rounded bg-slate-100 px-1">members-only</code> in Products. Membership requests
          arrive in Enquiries &amp; Visits.
        </p>
      </div>

      <form
        className="flex flex-wrap items-center gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          setQuery(search.trim());
        }}
      >
        <label className="relative min-w-[16rem] flex-1 sm:max-w-sm">
          <span className="sr-only">Search customers</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Name, email or phone"
            className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm"
          />
        </label>
        <button type="submit" className="h-10 rounded-md bg-slate-900 px-4 text-sm font-medium text-white">
          Search
        </button>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={vipOnly} onChange={(event) => setVipOnly(event.target.checked)} />
          VIP members only
        </label>
        {!isLoading && (
          <span className="text-sm text-slate-500">
            {members.length} shown · {vipCount} VIP
          </span>
        )}
      </form>

      {error && <p className="rounded-md bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      {isLoading ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : members.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          <Users className="mx-auto mb-3 h-8 w-8 text-slate-300" />
          No customers found. Customers appear here once they register on the store.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
          {members.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{member.name || "Unnamed"}</span>
                  {member.is_vip && (
                    <Badge variant="success" size="sm">
                      <Crown className="mr-1 h-3 w-3" /> VIP
                    </Badge>
                  )}
                  {member.role !== "customer" && <Badge size="sm">{member.role.replace("_", " ")}</Badge>}
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                  <a href={`mailto:${member.email}`} className="inline-flex items-center gap-1 hover:underline">
                    <Mail className="h-3.5 w-3.5" /> {member.email}
                  </a>
                  {member.phone && (
                    <a href={`tel:${member.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 hover:underline">
                      <Phone className="h-3.5 w-3.5" /> {member.phone}
                    </a>
                  )}
                  <span className="text-slate-400">Joined {new Date(member.created_at).toLocaleDateString()}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void toggleVip(member)}
                disabled={busyId === member.id}
                aria-pressed={member.is_vip}
                className={`h-9 rounded-md px-4 text-sm font-medium transition-colors disabled:opacity-50 ${
                  member.is_vip
                    ? "border border-slate-200 bg-white text-slate-700 hover:border-rose-300 hover:text-rose-700"
                    : "bg-emerald-700 text-white hover:bg-emerald-800"
                }`}
              >
                {busyId === member.id ? "Saving…" : member.is_vip ? "Remove VIP" : "Make VIP"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
