"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "@/theme/ThemeProvider";
import { postAuth } from "@/lib/auth/client";
import {
  LayoutDashboard,
  Package,
  Layers,
  Archive,
  ShoppingCart,
  Tag,
  MessageSquare,
  Settings,
  History,
  Image as ImageIcon,
  ExternalLink,
  Menu,
  X,
  Inbox,
  ShoppingBag,
  Palette,
  Mail,
  UserCog,
  LogOut,
  Crown,
  BadgePercent,
} from "lucide-react";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Close on navigation and on Escape, so the overlay can never trap the user.
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSidebarOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSidebarOpen]);

  const navigation = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "Products", href: "/admin/products", icon: Package },
    { name: "Categories", href: "/admin/categories", icon: Layers },
    { name: "Inventory", href: "/admin/inventory", icon: Archive },
    { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
    { name: "Abandoned Checkouts", href: "/admin/abandoned-checkouts", icon: ShoppingBag },
    { name: "Offers & Prices", href: "/admin/pricing", icon: BadgePercent },
    { name: "Coupons", href: "/admin/coupons", icon: Tag },
    { name: "Reviews", href: "/admin/reviews", icon: MessageSquare },
    { name: "Enquiries & Visits", href: "/admin/enquiries", icon: Inbox },
    { name: "VIP Members", href: "/admin/members", icon: Crown },
    { name: "Newsletter", href: "/admin/newsletter", icon: Mail },
    { name: "Homepage Designer", href: "/admin/homepage/designer", icon: Palette },
    { name: "Media Library", href: "/admin/media", icon: ImageIcon },
    { name: "Shipping & Features", href: "/admin/settings", icon: Settings },
    { name: "Change History", href: "/admin/history", icon: History },
    { name: "My Account", href: "/admin/account", icon: UserCog },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col lg:flex-row font-body text-slate-800">
      {/* Mobile Top Navbar */}
      <div className="lg:hidden flex items-center justify-between bg-slate-900 text-white px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2 font-bold font-heading text-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/rarevo-mark-on-dark.svg" alt="" aria-hidden="true" className="h-6 w-6 flex-shrink-0" />
          <span className="truncate">{theme.brand.name}</span>
        </div>
        <button
          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
          className="p-1 text-slate-300 hover:text-white flex-shrink-0"
          aria-label="Toggle admin navigation"
          aria-expanded={isSidebarOpen}
        >
          {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile scrim */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 overflow-y-auto bg-slate-900 text-slate-300 flex flex-col justify-between transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-auto ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div>
          {/* Logo & Store Info */}
          <div className="p-5 border-b border-slate-800/80 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {theme.brand.logoOnDarkUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={theme.brand.logoOnDarkUrl} alt={theme.brand.name} className="h-12 w-auto flex-shrink-0" />
              ) : (
                <h2 className="text-base font-semibold font-heading text-white truncate">{theme.brand.name}</h2>
              )}
              <span className="text-[10px] uppercase font-bold tracking-widest text-brand-coral">
                Store
                <br />
                admin
              </span>
            </div>
            <Link
              href="/"
              target="_blank"
              className="p-1.5 rounded-brand bg-slate-800 text-slate-400 hover:text-white transition-colors"
              title="Open Live Storefront"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
          </div>

          {/* Nav Items */}
          <nav className="px-3 py-6 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              // The most specific matching entry wins, so the designer
              // (/admin/homepage/designer) doesn't also light up its parent.
              const matches = (href: string) =>
                href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
              const isActive =
                matches(item.href) &&
                !navigation.some((other) => other.href.length > item.href.length && matches(other.href));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-brand text-xs font-semibold uppercase tracking-wider transition-all ${
                    isActive
                      ? "bg-brand-primary text-white shadow-sm"
                      : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Storefront Link */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/50 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={async () => {
              await postAuth("logout");
              window.location.href = "/login";
            }}
            className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-slate-400 hover:text-white font-semibold"
          >
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
          <Link
            href="/"
            className="text-[11px] text-brand-coral hover:underline font-semibold"
          >
            View store &#8599;
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-4 sm:p-8 md:p-10">{children}</main>
      </div>
    </div>
  );
}
