import type React from "react";
import { AdminShell } from "./AdminShell";

/**
 * Every admin screen reads live data (orders, stock, leads). Without this, a
 * page that touches no request API — the Overview — was prerendered once at
 * build time and kept showing the orders that existed on deploy day, which
 * read as "my new order never arrived".
 */
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
