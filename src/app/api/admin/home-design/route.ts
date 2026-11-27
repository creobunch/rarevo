import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { HOME_DESIGN_KEY, HomeDesignService } from "@/services/home-design.service";
import { ChangeLogService } from "@/services/changelog.service";
import { defaultHomeDesign } from "@/theme/home-design";

/** GET: the live design plus the built-in one (for "reset"). PUT: publish a design. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  return NextResponse.json({ success: true, data: { design: await HomeDesignService.get(), defaults: defaultHomeDesign() } });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  try {
    const before = await HomeDesignService.get();
    const design = await HomeDesignService.save(await request.json());
    await ChangeLogService.record({
      entityType: "settings",
      entityId: HOME_DESIGN_KEY,
      entityLabel: "Homepage design",
      action: "update",
      summary: "Published the homepage design",
      before: before as unknown as Record<string, unknown>,
      after: design as unknown as Record<string, unknown>,
      actor: auth.user,
    });
    revalidatePath("/");
    return NextResponse.json({ success: true, data: design });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issue = error.issues[0];
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: `${issue?.message ?? "Check the design"} (${issue?.path.join(" › ")})` } },
        { status: 400 }
      );
    }
    console.error("[home-design] save failed:", error);
    return NextResponse.json({ success: false, error: { code: "SAVE_FAILED", message: "Could not publish. Please try again." } }, { status: 500 });
  }
}
