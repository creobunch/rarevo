"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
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
 * Storefront header: an ink utility bar with the store's promises, then the
 * logo, one menu per audience (Girls, Boys, Unisex, from the live category
 * tree) with style tiles and age shortcuts, and search, account, wishlist and
 * the bag on the right. Phones get a compact bar with a full-width search
 * field and a bottom tab bar.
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
  const extraNav = (theme.navigation ?? []).filter((link) => link.href !== "/products");

  const cartTotal = formatPrice(calculatedCart?.subtotal ?? 0);
  const navButtonClass =
    "inline-flex h-10 items-center gap-1 whitespace-nowrap rounded-full px-3 xl:px-4 text-[15px] font-bold text-brand-ink transition-colors hover:bg-brand-tint hover:text-brand-primary aria-expanded:bg-brand-tint aria-expanded:text-brand-primary";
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
          width={190}
          height={106}
          className="h-11 w-auto sm:h-12 lg:h-[60px]"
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
            <img src="/brand/little-cherries-mark-on-dark.svg" alt="" aria-hidden="true" className="h-5 w-5" />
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
                {(close) => <AudiencePanel category={category} onNavigate={close} />}
              </MegaMenu>
            ))}
            {extraNav.map((link) => (
              <Link key={link.href} href={link.href} className={navButtonClass}>
                {link.label}
              </Link>
            ))}
            <Link href="/products" className={navButtonClass}>
              Shop all
            </Link>
          </nav>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search for products"
              className="flex h-11 items-center gap-2 rounded-full bg-brand-subtle px-4 text-sm font-semibold text-brand-muted-ink ring-1 ring-brand-border transition-colors hover:ring-brand-ink xl:w-56"
            >
              <Search className="h-4 w-4 flex-shrink-0 text-brand-ink" aria-hidden="true" />
              <span className="hidden truncate xl:inline">Search styles</span>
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
              className="relative flex h-11 items-center gap-2 rounded-full bg-brand-ink pl-4 pr-5 text-sm font-extrabold text-white transition-colors hover:bg-brand-primary"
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
              Search dresses, sets, tees...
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
            <DrawerGroup title="Shop" links={[...categoryLinks, { label: "Shop all", href: "/products" }]} />
            <div className="border-b border-brand-border px-5 py-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-faint-ink">Shop by age</p>
              <AgeChips />
            </div>
            <DrawerGroup
              title="Help"
              links={[...extraNav, ...theme.topBarLinks, { label: "My account", href: "/account" }]}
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
            className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-brand-border bg-brand-surface pb-[env(safe-area-inset-bottom)] shadow-bar-up lg:hidden"
          >
            <TabLink href="/products" label="Shop" icon={<LayoutGrid className="h-5 w-5" />} />
            {wishlistEnabled ? (
              <TabLink
                href="/wishlist"
                label="Wishlist"
                icon={<Heart className="h-5 w-5" />}
                count={totalWishlistCount}
              />
            ) : (
              <button
                type="button"
                onClick={() => setIsSearchOpen(true)}
                className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-brand-ink"
              >
                <Search className="h-5 w-5" />
                Search
              </button>
            )}
            <button
              type="button"
              onClick={openMiniCart}
              className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-brand-ink"
            >
              <span className="relative">
                <ShoppingBag className="h-5 w-5" />
                <CountBadge count={totalItemCount} />
              </span>
              Bag
            </button>
            <TabLink href="/account" label="My account" icon={<User className="h-5 w-5" />} />
          </nav>
          {/* Keeps the last of the page clear of the fixed tab bar. */}
          <div aria-hidden="true" className="order-last h-16 bg-brand-ink lg:hidden" />
        </>
      )}

      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
    </>
  );
}

function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-1.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold text-white">
      {count}
    </span>
  );
}

function TabLink({
  href,
  label,
  icon,
  count = 0,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  count?: number;
}) {
  return (
    <Link
      href={href}
      className="flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-brand-ink"
    >
      <span className="relative">
        {icon}
        <CountBadge count={count} />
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


/** Age shortcuts: each is a size filter, on one audience or the whole catalogue. */
const AGES = [
  { value: "2-3Y", label: "2–3 yrs" },
  { value: "3-4Y", label: "3–4 yrs" },
  { value: "4-5Y", label: "4–5 yrs" },
  { value: "5-6Y", label: "5–6 yrs" },
  { value: "7-8Y", label: "7–8 yrs" },
];

function AgeChips({ categorySlug, onNavigate }: { categorySlug?: string; onNavigate?: () => void }) {
  const base = categorySlug ? `/categories/${categorySlug}` : "/products";
  return (
    <ul className="flex flex-wrap gap-2">
      {AGES.map((age) => (
        <li key={age.value}>
          <Link
            href={`${base}?size=${encodeURIComponent(age.value)}`}
            onClick={onNavigate}
            className="inline-flex rounded-full bg-white px-3.5 py-2 text-sm font-bold text-brand-ink ring-1 ring-brand-border transition-colors hover:bg-brand-ink hover:text-white"
          >
            {age.label}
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

const TILE_GROUNDS = ["bg-candy-blush", "bg-candy-sky", "bg-candy-mint", "bg-candy-lilac", "bg-candy-butter"];

/**
 * Each audience's feature card: a styled banner whose left side is left empty
 * for the copy. An audience without one falls back to its category photo.
 */
const FEATURES: Record<string, { line: string; image?: string }> = {
  girls: { line: "Twirl-ready frocks in soft, breathable cotton", image: "/brand/menu/girls.webp" },
  boys: { line: "Polos, cargos and tees built for play", image: "/brand/menu/boys.webp" },
  unisex: { line: "Matching co-ords for every little one", image: "/brand/menu/unisex.webp" },
};

/**
 * One audience's menu (Girls, Boys, Unisex): its styles as picture tiles, a
 * feature card for the audience that takes whatever width the tiles leave (so
 * an audience with one style never shows an empty grid), then ages as quick
 * filters inside that audience.
 */
function AudiencePanel({ category, onNavigate }: { category: MenuCategory; onNavigate: () => void }) {
  const styles = (category.subcategories ?? []).flatMap(leaves);
  const tiles = styles.length ? styles : [category];
  const name = category.name.toLowerCase();
  const feature = FEATURES[category.slug];
  return (
    <div className="grid gap-6 p-6 lg:grid-cols-[auto_minmax(0,1fr)_14rem] xl:grid-cols-[auto_minmax(0,1fr)_17rem]">
      <div>
        <p className="mb-4 text-xs font-bold uppercase tracking-wider text-brand-faint-ink">Shop by style</p>
        <ul
          className="grid gap-3"
          style={{ gridTemplateColumns: `repeat(${Math.min(tiles.length, 3)}, clamp(8rem, 11vw, 10.5rem))` }}
        >
          {tiles.map((sub, i) => (
            <li key={sub.slug}>
              <Link
                href={`/categories/${sub.slug}`}
                onClick={onNavigate}
                className={`group flex flex-col overflow-hidden rounded-brand-lg ${TILE_GROUNDS[i % TILE_GROUNDS.length]} p-2 transition-transform hover:-translate-y-0.5`}
              >
                <span className="relative block aspect-[4/5] overflow-hidden rounded-brand bg-white">
                  {sub.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={sub.imageUrl}
                      alt=""
                      decoding="async"
                      className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                </span>
                <span className="flex items-center justify-between px-1 pb-0.5 pt-2 font-heading text-base font-semibold text-brand-ink">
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
        className="group relative hidden min-h-[15rem] overflow-hidden rounded-brand-xl bg-candy-blush lg:block"
      >
        {(feature?.image || category.imageUrl) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={feature?.image || category.imageUrl || ""}
            alt=""
            decoding="async"
            className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
              feature?.image ? "object-right" : "object-[center_25%]"
            }`}
          />
        )}
        {feature?.image ? (
          <span className="absolute inset-y-0 left-0 flex w-[52%] flex-col justify-center p-6 text-brand-ink">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-primary">The {name} edit</span>
            <span className="mt-1.5 block font-heading text-xl font-semibold leading-tight xl:text-2xl">{feature.line}</span>
            <span className="mt-4 inline-flex w-fit items-center gap-1 rounded-full bg-brand-ink px-4 py-2 text-sm font-extrabold text-white transition-colors group-hover:bg-brand-primary">
              Shop all {name} <ChevronRight className="h-4 w-4" />
            </span>
          </span>
        ) : (
          <>
            <span className="absolute inset-0 bg-gradient-to-t from-brand-ink/75 via-brand-ink/10 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 p-5 text-white">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/80">The {name} edit</span>
              <span className="mt-1 block font-heading text-xl font-semibold leading-tight xl:text-2xl">
                {feature?.line ?? `Everything for ${name}`}
              </span>
              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-brand-ink transition-colors group-hover:bg-brand-primary group-hover:text-white">
                Shop all {name} <ChevronRight className="h-4 w-4" />
              </span>
            </span>
          </>
        )}
      </Link>

      <div className="flex flex-col rounded-brand-xl bg-brand-subtle p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-brand-faint-ink">{category.name} by age</p>
        <div className="mt-3">
          <AgeChips categorySlug={category.slug} onNavigate={onNavigate} />
        </div>
        <Link
          href="/size-guide"
          onClick={onNavigate}
          className="mt-auto inline-flex items-center gap-1 pt-5 text-sm font-extrabold text-brand-ink hover:text-brand-primary"
        >
          Not sure of the size? Size guide <ChevronRight className="h-4 w-4" />
        </Link>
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
