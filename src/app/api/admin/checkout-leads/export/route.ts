import ExcelJS from "exceljs";
import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/session";
import { CheckoutLeadService } from "@/services/checkout-lead.service";

/** Every abandoned checkout (all statuses) as an .xlsx workbook. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth.response) return auth.response;

  const leads = await CheckoutLeadService.list(undefined);
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Abandoned checkouts");
  sheet.columns = [
    { header: "Started", key: "created_at", width: 20 },
    { header: "Last update", key: "updated_at", width: 20 },
    { header: "Status", key: "status", width: 12 },
    { header: "Name", key: "name", width: 22 },
    { header: "Email", key: "email", width: 28 },
    { header: "Phone", key: "phone", width: 16 },
    { header: "Address", key: "address", width: 40 },
    { header: "City", key: "city", width: 16 },
    { header: "Country", key: "country", width: 10 },
    { header: "Items", key: "items", width: 50 },
    { header: "Cart total", key: "cart_total", width: 12 },
    { header: "Currency", key: "currency", width: 9 },
    { header: "Order number", key: "order_number", width: 16 },
    { header: "Notes", key: "admin_notes", width: 30 },
  ];
  sheet.getRow(1).font = { bold: true };
  sheet.views = [{ state: "frozen", ySplit: 1 }];

  // Neutralise spreadsheet formulas in shopper-typed text (=, +, -, @).
  const safe = (v: unknown) => String(v ?? "").replace(/^[=+\-@]/, "'$&");
  for (const lead of leads) {
    const a = lead.address ?? {};
    sheet.addRow({
      created_at: new Date(lead.created_at),
      updated_at: new Date(lead.updated_at),
      status: lead.status,
      name: safe(lead.name),
      email: safe(lead.email),
      phone: safe(lead.phone),
      address: safe([a.address_1, a.address_2, a.state, a.postal_code].filter(Boolean).join(", ")),
      city: safe(a.city),
      country: safe(a.country),
      items: safe(
        lead.items
          .map((i) => {
            const opts = Object.values(i.attributes ?? {}).join("/");
            return `${i.quantity} x ${i.name}${opts ? ` (${opts})` : ""}`;
          })
          .join("; ")
      ),
      cart_total: Number(lead.cart_total),
      currency: safe(lead.currency),
      order_number: safe(lead.order_number),
      admin_notes: safe(lead.admin_notes),
    });
  }
  sheet.getColumn("created_at").numFmt = "yyyy-mm-dd hh:mm";
  sheet.getColumn("updated_at").numFmt = "yyyy-mm-dd hh:mm";
  sheet.getColumn("cart_total").numFmt = "0.00";

  const buffer = await workbook.xlsx.writeBuffer();
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(buffer as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="abandoned-checkouts-${date}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
