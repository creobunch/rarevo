import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { RepositoryFactory } from "@/repositories/repository.factory";

/** GET /api/admin/members?search=&vip=1 — customer accounts, VIPs first. */
export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  const params = request.nextUrl.searchParams;
  try {
    const users = await RepositoryFactory.getUserRepository().listCustomers({
      search: params.get("search")?.slice(0, 120) || undefined,
      vipOnly: params.get("vip") === "1",
    });
    return NextResponse.json({
      success: true,
      data: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone ?? null,
        role: u.role,
        is_vip: Boolean(u.is_vip),
        created_at: u.created_at,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: { code: "FETCH_MEMBERS_ERROR", message: (error as Error).message } },
      { status: 500 }
    );
  }
}
