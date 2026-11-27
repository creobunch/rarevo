import { NextRequest, NextResponse } from "next/server";
import { CheckoutLeadService } from "@/services/checkout-lead.service";
import { requireAdmin } from "@/lib/auth/session";

/** PATCH /api/admin/checkout-leads/[id] — body: { status?, adminNotes? }. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const updated = await CheckoutLeadService.update(id, { status: body.status, adminNotes: body.adminNotes });
  return updated
    ? NextResponse.json({ success: true })
    : NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Lead not found" } }, { status: 404 });
}
