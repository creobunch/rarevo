import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { RepositoryFactory } from "@/repositories/repository.factory";

const bodySchema = z.object({ isVip: z.boolean() });

/** PATCH /api/admin/members/:id { isVip } — grant or remove VIP membership. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!z.string().uuid().safeParse(id).success || !parsed.success) {
    return NextResponse.json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid request." } }, { status: 400 });
  }
  const repo = RepositoryFactory.getUserRepository();
  const member = await repo.findByIdAsService(id);
  if (!member) {
    return NextResponse.json({ success: false, error: { code: "NOT_FOUND", message: "Customer not found." } }, { status: 404 });
  }
  const ok = await repo.setVip(id, parsed.data.isVip);
  if (!ok) {
    return NextResponse.json({ success: false, error: { code: "UPDATE_FAILED", message: "Could not update membership." } }, { status: 500 });
  }
  console.info(`[members] ${auth.user.email} ${parsed.data.isVip ? "granted" : "removed"} VIP for ${member.email}`);
  return NextResponse.json({ success: true, data: { id, is_vip: parsed.data.isVip } });
}
