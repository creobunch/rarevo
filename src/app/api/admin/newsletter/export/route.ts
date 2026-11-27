import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { LeadCaptureService } from "@/services/lead-capture.service";

/** CSV of active subscribers, for importing into Mailchimp, Brevo, etc. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const rows = (await LeadCaptureService.listNewsletter()).filter((s) => !s.unsubscribed_at);
  // Quote every cell, and neutralise spreadsheet formulas (=, +, -, @).
  const cell = (v: string | null) => `"${String(v ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const csv = ["email,source,subscribed_at", ...rows.map((r) => [cell(r.email), cell(r.source), cell(String(r.consented_at))].join(","))].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-subscribers.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
