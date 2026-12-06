import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { revalidateCatalog } from "@/lib/cache/revalidate";
import { ProductService } from "@/services/product.service";
import { CategoryService } from "@/services/category.service";
import { ChangeLogService } from "@/services/changelog.service";
import { PricingService, PricingValidationError, type PriceEdit, type PricingResult } from "@/services/pricing.service";

export const dynamic = "force-dynamic";

/** GET /api/admin/pricing: every product with its sizes, and the categories. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;
  try {
    const [products, categories] = await Promise.all([
      ProductService.getAllAdminProducts(),
      CategoryService.getCategories(false),
    ]);
    return NextResponse.json({ success: true, data: { products, categories } });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: { code: "FETCH_PRICING_ERROR", message: error.message } },
      { status: 500 }
    );
  }
}

const ids = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];

/**
 * POST /api/admin/pricing
 *
 *   { action: "update_prices", edits: [{ id, price, compare_at_price }] }
 *   { action: "adjust_prices", ids, percent }
 *   { action: "start_offer", ids, percent, starts_at, ends_at }
 *   { action: "end_offer", ids }
 */
export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  try {
    const body = await request.json();
    let result: PricingResult;
    let affected = 0;
    let summary = "";

    switch (body?.action) {
      case "update_prices": {
        const edits: PriceEdit[] = (Array.isArray(body.edits) ? body.edits : [])
          .filter((e: any) => e && typeof e.id === "string")
          .map((e: any) => ({
            id: e.id,
            price: Number(e.price),
            compare_at_price:
              e.compare_at_price === null || e.compare_at_price === "" || e.compare_at_price === undefined
                ? null
                : Number(e.compare_at_price),
          }));
        if (edits.length === 0) throw new PricingValidationError("There are no changes to save.");
        result = await PricingService.updatePrices(edits);
        affected = result.affected;
        summary = `Edited prices on ${affected} products`;
        break;
      }
      case "adjust_prices": {
        const percent = Number(body.percent);
        result = await PricingService.adjustPrices(ids(body.ids), percent);
        affected = result.affected;
        summary = `Changed prices on ${affected} products by ${percent > 0 ? "+" : ""}${percent}%`;
        break;
      }
      case "start_offer": {
        const percent = Number(body.percent);
        const startsAt = typeof body.starts_at === "string" && body.starts_at ? body.starts_at : null;
        const endsAt = typeof body.ends_at === "string" && body.ends_at ? body.ends_at : null;
        result = await PricingService.startOffer(ids(body.ids), percent, startsAt, endsAt);
        affected = result.affected;
        summary = `Started a ${percent}% offer on ${affected} products${endsAt ? ` until ${endsAt}` : ""}`;
        break;
      }
      case "end_offer": {
        result = await PricingService.endOffer(ids(body.ids));
        affected = result.affected;
        summary = `Ended the offer on ${affected} products`;
        break;
      }
      default:
        throw new PricingValidationError("Unknown action.");
    }

    await ChangeLogService.record({
      entityType: "product",
      entityId: "pricing",
      entityLabel: `${affected} products`,
      action: "update",
      summary,
      // Undo (Change History) writes `pricing` back as it was.
      before: { pricing: result.before },
      after: body,
      actor: auth.user,
    });

    // Prices show on every listing, rail and feed.
    revalidateCatalog();
    return NextResponse.json({ success: true, data: { affected } });
  } catch (error: any) {
    const known = error instanceof PricingValidationError;
    return NextResponse.json(
      { success: false, error: { code: known ? "VALIDATION_ERROR" : "PRICING_ERROR", message: error.message } },
      { status: known ? 400 : 500 }
    );
  }
}
