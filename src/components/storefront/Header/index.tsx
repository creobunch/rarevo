"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  Crown,
  MessageCircle,
  ChevronDown,
  ChevronRight,
  Heart,
  LayoutGrid,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { useCart } from "@/features/cart/CartContext";
import { useWishlist } from "@/features/wishlist/WishlistContext";
import { useStoreFeatures } from "@/features/settings/StoreFeaturesContext";
import { useTheme } from "@/theme/ThemeProvider";
import { formatPrice } from "@/lib/config/store.config";
import { SearchModal } from "../SearchModal";
import { WhatsAppIcon } from "../WhatsAppIcon";
import { whatsappHref } from "@/lib/seo/site";

export interface MenuCategory {
  /** Matches `MenuBrand.categoryIds`. Without it the category lists no brands. */
  id?: string;
  name: string;
  slug: string;
  imageUrl?: string | null;
  /** Nested to any depth; the menu shows two levels under each top category. */
  subcategories?: MenuCategory[];
}

export interface MenuBrand {
  name: string;
  count: number;
  /** Categories the brand is stocked in. */
  categoryIds?: string[];
}

export interface HeaderProps {
  /**
   * Top-level storefront categories resolved on the server, with their
   * subcategories. Used as the default navigation so a new client store has a
   * populated menu without editing code.
   */
  categories?: MenuCategory[];
  /** Catalog brands, most-stocked first. Empty hides the Brands menu. */
  brands?: MenuBrand[];
}

/**
 * Storefront header: a deep utility bar with the showroom's promises and VIP
 * links, then the logo, one menu per room (Living, Bedroom, Dining..., from
 * the live category tree) with piece tiles and the showroom services, and
 * search, account, wishlist and the bag on the right. Phones get a compact bar
 * with a full-width search field and a bottom tab bar.
 */
export function Header({ categories = [] }: HeaderProps) {
  const { theme } = useTheme();
  const { totalItemCount, calculatedCart, openMiniCart } = useCart();
  const { totalWishlistCount } = useWishlist();
  const { wishlist: wishlistEnabled } = useStoreFeatures();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const menus = useMenuState();
  const pathname = usePathname();
  const whatsappNumber = process.env.NEXT_PUBLIC_STORE_WHATSAPP?.trim();
  const whatsappLink = whatsappNumber
    ? whatsappHref(whatsappNumber, "Hi Rarevo, I'd like to know more about your furniture.")
    : "/contact";
  const isActive = (prefix: string) => pathname === prefix || (pathname ?? "").startsWith(prefix + "/");

  // Close the drawer on navigation, otherwise it stays open over the new page.
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Publish the sticky header's height as --header-h so other sticky bars
  // (catalog filters, sort bar) can sit right under it.
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const sync = () =>
      document.documentElement.style.setProperty(
        "--header-h",
        theme.styling.headerSticky ? `${el.offsetHeight}px` : "0px"
      );
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    return () => observer.disconnect();
  }, [theme.styling.headerSticky]);

  // Category links are data, not component constants: slugs are
  // client-specific (AGENTS.md sections 2 and 9).
  // Top categories with their own categories set in beneath them.
  const categoryLinks = categories.flatMap((c) => [
    { label: c.name, href: `/categories/${c.slug}` },
    ...(c.subcategories ?? []).map((sub) => ({ label: sub.name, href: `/categories/${sub.slug}`, nested: true })),
  ]);

  const cartTotal = formatPrice(calculatedCart?.subtotal ?? 0);
  const navButtonClass =
    "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-2.5 xl:px-3.5 text-[14px] font-medium text-brand-ink transition-colors hover:bg-brand-tint hover:text-brand-primary aria-expanded:bg-brand-tint aria-expanded:text-brand-primary";
  const iconButtonClass =
    "flex h-11 w-11 items-center justify-center rounded-full text-brand-ink transition-colors hover:bg-brand-tint hover:text-brand-primary";

  const logo = (
    <Link href="/" className="inline-flex items-center" aria-label={`${theme.brand.name} home`}>
      {theme.brand.logoUrl ? (
        // A plain img: the SVG wordmark is tiny and must not wait on the
        // image optimiser before the header is usable.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={theme.brand.logoUrl}
          alt={theme.brand.name}
          width={200}
          height={48}
          className="h-8 w-auto sm:h-9 lg:h-11"
        />
      ) : (
        <span className="font-wordmark text-2xl font-semibold tracking-wide text-brand-primary">
          {theme.brand.name}
        </span>
      )}
    </Link>
  );

  return (
    <>
      {/* Utility bar */}
      <div className="hidden bg-brand-secondary text-brand-ivory md:block">
        <div className="store-container flex h-10 items-center justify-between gap-4 text-xs font-semibold">
          <p className="flex items-center gap-2 truncate opacity-90">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/rarevo-mark-on-dark.svg" alt="" aria-hidden="true" className="h-4 w-auto" />
            {theme.home.ticker.slice(0, 3).join("  ·  ")}
          </p>
          <nav aria-label="Utility" className="flex items-center divide-x divide-brand-ivory/30">
            {theme.topBarLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="px-3 font-medium transition-opacity last:pr-0 hover:opacity-80"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <header
        ref={headerRef}
        className={`${
          theme.styling.headerSticky ? "sticky top-0" : "relative"
        } z-40 w-full border-b border-brand-border bg-white/95 backdrop-blur`}
      >
        {theme.styling.announcementBar.enabled && theme.styling.announcementBar.text && (
          <div className="bg-brand-primary px-4 py-2 text-center text-xs font-medium text-white">
            <Link href={theme.styling.announcementBar.link || "/products"} className="hover:underline">
              {theme.styling.announcementBar.text}
            </Link>
          </div>
        )}

        {/* Desktop. `relative` anchors the full-width menu panels. */}
        <div className="store-container relative hidden h-[84px] grid-cols-[auto_1fr_auto] items-center gap-4 xl:gap-8 lg:grid">
          {logo}

          <nav aria-label="Main" className="flex h-full items-center justify-center gap-0.5 xl:gap-2">
            {categories.map((category) => (
              <MegaMenu
                key={category.slug}
                id={category.slug}
                menus={menus}
                label={category.name}
                buttonClassName={navButtonClass}
              >
                {(close) => <RoomPanel category={category} onNavigate={close} />}
              </MegaMenu>
            ))}
            {/* The VIP links live in the utility bar above; the main row stays
                for the rooms, so it never crowds at laptop widths. */}
            <Link href="/products" className={`${navButtonClass} hidden xl:inline-flex`}>
              Shop all
            </Link>
          </nav>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search for products"
              className="flex h-11 items-center gap-2 rounded-full bg-brand-subtle px-4 text-sm font-medium text-brand-muted-ink ring-1 ring-brand-border transition-colors hover:ring-brand-ink 2xl:w-52"
            >
              <Search className="h-4 w-4 flex-shrink-0 text-brand-ink" aria-hidden="true" />
              <span className="hidden truncate 2xl:inline">Search furniture</span>
            </button>
            <Link href="/account" aria-label="My account" className={iconButtonClass}>
              <User className="h-5 w-5" />
            </Link>
            {wishlistEnabled && (
              <Link href="/wishlist" aria-label={`Wishlist, ${totalWishlistCount} items`} className={`relative ${iconButtonClass}`}>
                <Heart className="h-5 w-5" />
                <CountBadge count={totalWishlistCount} />
              </Link>
            )}
            <button
              type="button"
              onClick={openMiniCart}
              aria-label={`Open bag, ${totalItemCount} items, ${cartTotal}`}
              className="relative flex h-11 items-center gap-2 rounded-full bg-brand-primary pl-4 pr-5 text-sm font-medium text-white transition-colors hover:bg-brand-primary-hover"
            >
              <ShoppingBag className="h-5 w-5" />
              <span>{cartTotal}</span>
              <CountBadge count={totalItemCount} />
            </button>
          </div>
        </div>

        {/* Phone and tablet */}
        <div className="lg:hidden">
          <div className="store-container grid h-14 grid-cols-[1fr_auto_1fr] items-center">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="-ml-2 justify-self-start p-2 text-brand-ink"
              aria-label="Open menu"
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              <Menu className="h-6 w-6" />
            </button>
            {logo}
            <button
              type="button"
              onClick={openMiniCart}
              className="relative -mr-2 justify-self-end p-2 text-brand-ink"
              aria-label={`Open cart, ${totalItemCount} items`}
            >
              <ShoppingBag className="h-6 w-6" />
              <CountBadge count={totalItemCount} />
            </button>
          </div>
          <div className="store-container pb-3">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="flex h-10 w-full items-center justify-between rounded-full bg-brand-subtle px-4 text-sm font-semibold text-brand-muted-ink ring-1 ring-brand-border"
            >
              Search sofas, recliners, chairs...
              <Search className="h-4 w-4 text-brand-ink" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button
            type="button"
            className="absolute inset-0 bg-brand-ink/40"
            aria-label="Close menu"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <nav
            id="mobile-navigation"
            className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col overflow-y-auto bg-brand-surface shadow-elevated"
          >
            <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
              {logo}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                className="-mr-2 p-2 text-brand-ink"
                aria-label="Close menu"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <DrawerGroup title="Shop by room" links={[...categoryLinks, { label: "Shop all", href: "/products" }]} />
            <div className="border-b border-brand-border px-5 py-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-brand-faint-ink">Rarevo VIP</p>
              <ServiceLinks />
            </div>
            <DrawerGroup
              title="Help"
              links={[
                ...theme.topBarLinks.filter((link) => !["/visit", "/members"].includes(link.href)),
                { label: "My account", href: "/account" },
              ]}
            />
          </nav>
        </div>
      )}

      {/* Phone tab bar, as on Cedar. Hidden on the product page, which has its
          own sticky add-to-cart bar, and through checkout. */}
      {!/^\/(products\/[^/]+|checkout)/.test(pathname ?? "") && (
        <>
          <nav
            aria-label="Quick links"
            className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+10px)] z-40 lg:hidden"
          >
            <div className="grid grid-cols-5 items-end rounded-[26px] bg-white/90 px-1.5 pb-1.5 pt-1.5 shadow-[0_14px_40px_-12px_rgba(43,46,40,0.35)] ring-1 ring-brand-border/80 backdrop-blur-xl">
              <TabLink href="/products" label="Shop" icon={<LayoutGrid className="h-[21px] w-[21px]" />} active={isActive("/products") || isActive("/categories")} />
              {wishlistEnabled ? (
                <TabLink
                  href="/wishlist"
                  label="Wishlist"
                  icon={<Heart className="h-[21px] w-[21px]" />}
                  count={totalWishlistCount}
                  active={isActive("/wishlist")}
                />
              ) : (
                <button type="button" onClick={() => setIsSearchOpen(true)} className={tabClass(false)}>
                  <span className={tabIconClass(false)}>
                    <Search className="h-[21px] w-[21px]" />
                  </span>
                  Search
                </button>
              )}
              <a
                href={whatsappLink}
                target={whatsappNumber ? "_blank" : undefined}
                rel={whatsappNumber ? "noopener noreferrer" : undefined}
                aria-label="Chat with Rarevo on WhatsApp"
                className="group flex flex-col items-center gap-1 pb-0.5 text-[10.5px] font-semibold text-brand-primary"
              >
                <span className="-mt-7 flex h-[58px] w-[58px] items-center justify-center rounded-full bg-brand-primary text-white shadow-[0_10px_24px_-8px_rgba(99,122,75,0.9)] ring-[5px] ring-brand-ivory transition-transform duration-200 group-active:scale-95">
                  <WhatsAppIcon className="h-7 w-7" />
                </span>
                WhatsApp
              </a>
              <button type="button" onClick={openMiniCart} aria-label={`Bag, ${totalItemCount} items`} className={tabClass(false)}>
                <span className={tabIconClass(false)}>
                  <span className="relative">
                    <ShoppingBag className="h-[21px] w-[21px]" />
                    <CountBadge count={totalItemCount} />
                  </span>
                </span>
                Bag
              </button>
              <TabLink href="/account" label="Account" icon={<User className="h-[21px] w-[21px]" />} active={isActive("/account")} />
            </div>
          </nav>
          {/* Keeps the last of the page clear of the floating tab bar. */}
          <div aria-hidden="true" className="order-last h-[92px] bg-brand-500 lg:hidden" />
        </>
      )}

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold text-white ring-2 ring-white">
      {count}
    </span>
  );
}

function tabClass(active: boolean) {
  return `flex flex-col items-center gap-1 rounded-2xl pb-0.5 pt-1 text-[10.5px] transition-colors ${
    active ? "font-semibold text-brand-primary" : "font-medium text-brand-muted-ink"
  }`;
}

function tabIconClass(active: boolean) {
  return `relative flex h-9 w-12 items-center justify-center rounded-full transition-colors ${
    active ? "bg-brand-tint text-brand-primary" : "text-brand-ink"
  }`;
}

function TabLink({
  href,
  label,
  icon,
  count = 0,
  active = false,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
  active?: boolean;
}) {
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
      <span className={tabIconClass(active)}>
        <span className="relative">
          {icon}
          <CountBadge count={count} />
        </span>
      </span>
      {label}
    </Link>
  );
}

function DrawerGroup({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string; nested?: boolean }[];
}) {
  return (
    <div className="border-b border-brand-border px-5 py-4">
      <p className="mb-1 text-xs font-medium uppercase tracking-wider text-brand-faint-ink">{title}</p>
      <ul>
        {links.map((link) => (
          <li key={`${title}-${link.href}`}>
            <Link
              href={link.href}
              className={`block py-2.5 text-[15px] ${link.nested ? "pl-4 text-brand-muted-ink" : "text-brand-ink"}`}
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}


/** The showroom's personal services, linked from every menu. */
const SERVICES = [
  { icon: CalendarCheck, label: "Book a private visit", note: "See and feel a piece in our Palakkad showroom", href: "/visit" },
  { icon: Crown, label: "The members' lounge", note: "The members' collection for Rarevo VIPs", href: "/members" },
  { icon: MessageCircle, label: "Help choosing", note: "Sizes, finishes and fabrics, with our team", href: "/contact" },
];

function ServiceLinks({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <ul className="space-y-1">
      {SERVICES.map(({ icon: Icon, label, note, href }) => (
        <li key={href}>
          <Link href={href} onClick={onNavigate} className="group flex items-start gap-3 rounded-brand p-2 -mx-2 transition-colors hover:bg-brand-tint">
            <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white text-brand-primary ring-1 ring-brand-border">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-medium text-brand-ink group-hover:text-brand-primary">{label}</span>
              <span className="block text-xs text-brand-muted-ink">{note}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The categories at the bottom of a branch: the ones products are filed in. */
function leaves(category: MenuCategory): MenuCategory[] {
  const children = category.subcategories ?? [];
  return children.length === 0 ? [category] : children.flatMap(leaves);
}

const TILE_GROUNDS = ["bg-candy-mint", "bg-candy-blush", "bg-candy-butter", "bg-candy-sky", "bg-candy-peach"];

/**
 * One room's menu (Living, Bedroom, Dining...): its kinds of piece as picture
 * tiles, a feature card for the room that takes whatever width the tiles
 * leave, then the showroom's personal services.
 */
function RoomPanel({ category, onNavigate }: { category: MenuCategory; onNavigate: () => void }) {
  const kinds = (category.subcategories ?? []).flatMap(leaves);
  const tiles = kinds.length ? kinds : [category];
  const name = category.name.toLowerCase();
  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[auto_minmax(0,1fr)_16rem] xl:grid-cols-[auto_minmax(0,1fr)_18rem]">
      <div>
        <p className="mb-4 text-xs font-medium uppercase tracking-wider text-brand-faint-ink">{category.name}</p>
        <ul
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${Math.min(tiles.length, 3)}, clamp(8rem, 11vw, 10.5rem))` }}
        >
          {tiles.map((sub, i) => (
            <li key={sub.slug}>
              <Link
                href={`/categories/${sub.slug}`}
                onClick={onNavigate}
                className="group flex flex-col"
              >
                <span className={`relative block aspect-square overflow-hidden rounded-brand-lg ${TILE_GROUNDS[i % TILE_GROUNDS.length]}`}>
                  {sub.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sub.imageUrl}
                      alt=""
                      decoding="async"
                      className="h-full w-full object-cover mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </span>
                <span className="flex items-center justify-between px-0.5 pt-2 font-heading text-lg font-medium text-brand-ink">
                  {sub.name}
                  <ChevronRight className="h-4 w-4 text-brand-faint-ink transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>

      <Link
        href={`/categories/${category.slug}`}
        onClick={onNavigate}
        className="group relative hidden min-h-[15rem] overflow-hidden rounded-brand-xl bg-brand-muted lg:block"
      >
        {category.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.imageUrl}
            alt=""
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-[center_70%] transition-transform duration-700 group-hover:scale-105"
          />
        )}
        <span className="absolute inset-0 bg-gradient-to-t from-brand-ink/70 via-brand-ink/10 to-transparent" />
        <span className="absolute inset-x-0 bottom-0 p-5 text-white">
          <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/80">The {name} edit</span>
          <span className="mt-1 block font-heading text-2xl font-medium leading-tight">Everything for the {name}</span>
          <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-medium text-brand-ink transition-colors group-hover:bg-brand-primary group-hover:text-white">
            Shop {name} <ChevronRight className="h-4 w-4" />
          </span>
        </span>
      </Link>

      <div className="flex flex-col rounded-brand-xl bg-brand-subtle p-5">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-brand-faint-ink">Rarevo services</p>
        <ServiceLinks onNavigate={onNavigate} />
      </div>
    </div>
  );
}

/** How long a menu waits before closing once the pointer leaves it. */
const MENU_CLOSE_DELAY_MS = 300;
/** How long the pointer must rest on a trigger before its menu opens, so passing over it doesn't. */
const MENU_OPEN_DELAY_MS = 280;

/**
 * Which header menu is open, shared so only one is open at a time.
 *
 * Closing on pointer-out waits a moment: people head for the panel on a
 * diagonal rather than straight down, and the pointer briefly leaves the
 * trigger on the way. Entering any menu cancels the pending close.
 */
function useMenuState() {
  const [openId, setOpenId] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const pathname = usePathname();

  const cancel = () => window.clearTimeout(timer.current);
  const open = (id: string) => {
    cancel();
    setOpenId(id);
  };
  const closeNow = () => {
    cancel();
    setOpenId(null);
  };
  const closeSoon = () => {
    cancel();
    timer.current = window.setTimeout(() => setOpenId(null), MENU_CLOSE_DELAY_MS);
  };
  // Hover intent: moving from one open menu to the next switches at once.
  const openSoon = (id: string) => {
    cancel();
    if (openId) return setOpenId(id);
    timer.current = window.setTimeout(() => setOpenId(id), MENU_OPEN_DELAY_MS);
  };

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => setOpenId(null), [pathname]);

  return { openId, open, openSoon, closeNow, closeSoon };
}

type MenuState = ReturnType<typeof useMenuState>;

/**
 * Click- and hover-opened panel spanning the header's width. Closes on
 * Escape, on an outside click and on navigation, and is reachable from the
 * keyboard because the trigger is a real button. The wrapper fills the header
 * row's height, and an invisible band across the panel's full width covers
 * the strip of header between the trigger and the panel, so a pointer moving
 * down and sideways stays inside the menu.
 */
function MegaMenu({
  id,
  menus,
  label,
  icon,
  buttonClassName,
  children,
}: {
  id: string;
  menus: MenuState;
  label: string;
  icon?: React.ReactNode;
  buttonClassName: string;
  children: (close: () => void) => React.ReactNode;
}) {
  const open = menus.openId === id;
  const { closeNow } = menus;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeNow();
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) closeNow();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, closeNow]);

  return (
    <div
      ref={ref}
      className="flex h-full items-center"
      onMouseEnter={() => menus.openSoon(id)}
      onMouseLeave={menus.closeSoon}
    >
      <button
        type="button"
        className={buttonClassName}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => (open ? closeNow() : menus.open(id))}
      >
        <span className="flex items-center gap-2">
          {icon}
          {label}
        </span>
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="absolute inset-x-[15px] top-full z-50 xl:inset-x-6">
          <div aria-hidden="true" className="absolute inset-x-0 bottom-full h-5" />
          <div className="max-h-[75vh] overflow-y-auto rounded-b-brand-lg border border-t-0 border-brand-border bg-brand-surface shadow-elevated">
            {children(closeNow)}
          </div>
        </div>
      )}
    </div>
  );
}
