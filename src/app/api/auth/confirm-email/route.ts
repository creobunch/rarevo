import { NextResponse } from "next/server";
import { usesMySqlAuth } from "@/lib/auth/auth.factory";
import { confirmEmailChange } from "@/lib/auth/mysql-auth.provider";
import { getSiteUrl } from "@/lib/config/store.config";

/**
 * Landing point of the "confirm your new email" link (MySQL accounts).
 * Supabase accounts confirm through /auth/callback instead.
 */
export async function GET(request: Request) {
  const target = new URL("/account/security", getSiteUrl());
  if (!usesMySqlAuth()) return NextResponse.redirect(target);
  const token = new URL(request.url).searchParams.get("token") || "";
  const result = token ? await confirmEmailChange(token) : { ok: false as const, error: "That link is not valid." };
  target.searchParams.set(result.ok ? "notice" : "error", result.ok ? "Your email address has been updated." : result.error);
  return NextResponse.redirect(target);
}
