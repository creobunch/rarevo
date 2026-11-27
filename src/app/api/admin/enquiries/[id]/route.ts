import { NextRequest, NextResponse } from "next/server";
import { LeadCaptureService } from "@/services/lead-capture.service";
import { requireAdmin } from "@/lib/auth/session";

/** PATCH /api/admin/enquiries/[id] — move an enquiry through the inbox. Body: { status }. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const { id } = await params;
  const { status } = await request.json().catch(() => ({}));
  const updated = await LeadCaptureService.setEnquiryStatus(id, status);
  return updated
    ? NextResponse.json({ success: true })
    : NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Enquiry not found" } }, { status: 404 });
}
