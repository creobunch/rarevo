import React from "react";
import { Download, Mail } from "lucide-react";
import { LeadCaptureService } from "@/services/lead-capture.service";

/** Everyone who joined the newsletter from the footer or homepage. */
export default async function AdminNewsletterPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  let subscribers: Awaited<ReturnType<typeof LeadCaptureService.listNewsletter>> = [];
  let error: string | null = null;
  try {
    subscribers = await LeadCaptureService.listNewsletter();
  } catch (err) {
    console.error("[admin] newsletter:", err);
    error = "Could not load subscribers.";
  }
  const active = subscribers.filter((s) => !s.unsubscribed_at);
  const term = q.trim().toLowerCase();
  const shown = term ? subscribers.filter((s) => s.email.toLowerCase().includes(term)) : subscribers;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs uppercase font-bold tracking-widest text-emerald-600">Marketing</span>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900">Newsletter Subscribers</h1>
          <p className="mt-1 text-xs text-slate-500 max-w-xl">
            Emails from the &ldquo;Join the club&rdquo; form. Download the list to send campaigns from Mailchimp, Brevo or
            any email tool. Unsubscribed people are kept here for the record but left out of the download.
          </p>
        </div>
        <a
          href="/api/admin/newsletter/export"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-slate-700"
        >
          <Download className="h-4 w-4" /> Download CSV ({active.length})
        </a>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-brand-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Subscribed</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{active.length}</p>
        </div>
        <div className="rounded-brand-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Unsubscribed</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{subscribers.length - active.length}</p>
        </div>
      </div>

      <form method="get">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search email…"
          className="w-full sm:w-80 rounded-brand border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-slate-400 focus:outline-none"
        />
      </form>

      {error && <p role="alert" className="rounded-brand border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">{error}</p>}

      <div className="rounded-brand-xl border border-slate-200 bg-white shadow-subtle overflow-hidden">
        {shown.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            <Mail className="mx-auto mb-3 h-8 w-8 text-slate-300" />
            No subscribers yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 uppercase text-slate-500 border-b border-slate-200 font-semibold">
                <tr>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Joined from</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-semibold text-slate-800 break-all">
                      <a href={`mailto:${s.email}`} className="hover:underline">{s.email}</a>
                    </td>
                    <td className="py-3 px-4 text-slate-600">{s.source || "—"}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">{new Date(s.consented_at).toLocaleDateString()}</td>
                    <td className="py-3 px-4">
                      {s.unsubscribed_at ? (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-500">Unsubscribed</span>
                      ) : (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">Subscribed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
