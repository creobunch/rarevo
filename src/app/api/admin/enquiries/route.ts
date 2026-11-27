import { NextRequest, NextResponse } from "next/server";
import { LeadCaptureService } from "@/services/lead-capture.service";
import { requireAdmin } from "@/lib/auth/session";
import type { EnquiryStatus } from "@/types/database";

/** GET /api/admin/enquiries?status=new — the staff inbox, newest first. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const param = request.nextUrl.searchParams.get("status");
  const status = param && ["new", "in_progress", "closed"].includes(param) ? (param as EnquiryStatus) : undefined;
  try {
    return NextResponse.json({ success: true, data: await LeadCaptureService.listEnquiries(status) });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "FETCH_ENQUIRIES_ERROR", message: (error as Error).message } },
      { status: 500 }
    );
  }
}
