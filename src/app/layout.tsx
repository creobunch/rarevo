import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Poppins } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/theme/ThemeProvider";
import { CartProvider } from "@/features/cart/CartContext";
import { WishlistProvider } from "@/features/wishlist/WishlistContext";
import { ConsentProvider } from "@/features/consent/ConsentContext";
import { MiniCart } from "@/components/storefront/MiniCart";
import { ConsentDefaults } from "@/components/storefront/Analytics/ConsentDefaults";
import { getStoreDisplayName, getStoreTagline } from "@/lib/config/store.config";
import {
  absoluteUrl,
  getStoreDescription,
  getVerificationTokens,
  isIndexable,
} from "@/lib/seo/site";

/**
 * Cormorant Garamond for headings: a high-contrast book face that reads as
 * crafted and calm, the way a furniture atelier's catalogue does. Poppins for
 * the interface, the geometric sans of the logo's "premium furniture" line.
 * Both are self-hosted by next/font, so there is no layout shift and no
 * request to Google at run time.
 */
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-display",
  display: "swap",
});
const text = Poppins({ subsets: ["latin"], weight: ["300", "400", "500", "600", "700"], variable: "--font-text", display: "swap" });

const storeName = getStoreDisplayName();
const storeTagline = getStoreTagline();
const description = getStoreDescription();
const verification = getVerificationTokens();

/**
 * Metadata is derived from configuration, not hard-coded. A client name or
 * domain baked in here would ship to every store built from this template
 * (AGENTS.md sections 9 and 25).
 */
export const metadata: Metadata = {
  metadataBase: new URL(absoluteUrl("/")),
  title: {
    default: storeTagline ? `${storeName} | ${storeTagline}` : storeName,
    template: `%s | ${storeName}`,
  },
  description,
  applicationName: storeName,
  // Home page canonical; every route that needs its own overrides this.
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: storeName,
    description,
    url: absoluteUrl("/"),
    siteName: storeName,
    locale: process.env.NEXT_PUBLIC_LOCALE || "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: storeName,
    description,
  },
  // Preview and demo deployments are excluded from search entirely, so a
  // staging copy can never compete with the live store.
  robots: isIndexable()
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      }
    : { index: false, follow: false },
  verification: {
    google: verification.google,
    other: {
      ...(verification.bing ? { "msvalidate.01": verification.bing } : {}),
      ...(verification.pinterest ? { "p:domain_verify": verification.pinterest } : {}),
    },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f7f4ee",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang={process.env.NEXT_PUBLIC_HTML_LANG || "en"}
      className={`scroll-smooth ${display.variable} ${text.variable}`}
    >
      <head>
        {/* Must be the first script on the page: see ConsentDefaults. */}
        <ConsentDefaults />
      </head>
      <body className="min-h-screen bg-brand-ivory text-brand-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-brand focus:bg-brand-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <ConsentProvider>
            <CartProvider>
              <WishlistProvider>
                {children}
                <MiniCart />
              </WishlistProvider>
            </CartProvider>
          </ConsentProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
