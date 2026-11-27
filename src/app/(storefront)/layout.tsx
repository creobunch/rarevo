import React from "react";
import { Header, type MenuCategory } from "@/components/storefront/Header";
import type { Category } from "@/types/database";
import { Footer } from "@/components/storefront/Footer";
import { Analytics } from "@/components/storefront/Analytics";
import { CookieConsent } from "@/components/storefront/CookieConsent";
import { JsonLd } from "@/components/seo/JsonLd";
import { CategoryService } from "@/services/category.service";
import { SettingsService } from "@/services/settings.service";
import { StoreFeaturesProvider } from "@/features/settings/StoreFeaturesContext";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import { ShoppingAssistant } from "@/components/storefront/ShoppingAssistant";
import { isAssistantEnabled } from "@/lib/assistant/assistant.factory";
import { getStoreContact, whatsappHref } from "@/lib/seo/site";
import { getStoreDisplayName } from "@/lib/config/store.config";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Navigation reflects the real catalog rather than hard-coded slugs.
  // Feature switches are read once here and handed to the tree, so a client
  // component can hide a feature without fetching its own copy.
  const [categories, features] = await Promise.all([
    CategoryService.getCategories(true),
    SettingsService.getStoreFeatures(),
  ]);
  const { whatsapp } = getStoreContact();
  const navCategories = categories.map((c) => ({ name: c.name, slug: c.slug }));
  const toMenu = (c: Category): MenuCategory => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    imageUrl: c.image_url ?? null,
    subcategories: (c.subcategories ?? []).map(toMenu),
  });
  const menuCategories = categories.map(toMenu);

  return (
    <StoreFeaturesProvider features={features}>
      {/* Site-wide entity markup. Emitted once at the layout so every page
          carries it, and referenced by @id from the per-page Product and
          Breadcrumb blocks rather than being repeated. */}
      <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />

      <div className="flex min-h-screen flex-col justify-between bg-brand-subtle">
        <Header categories={menuCategories} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer categories={navCategories} />
        <Analytics />
        <CookieConsent />
        {isAssistantEnabled() && (
          <ShoppingAssistant
            storeName={getStoreDisplayName()}
            whatsappHref={whatsapp ? whatsappHref(whatsapp) : undefined}
            starters={[
              "Help me find a dress for a 4 year old",
              "Which size fits my child?",
              "Show me matching sets for boys",
              "How does delivery work?",
            ]}
          />
        )}
      </div>
    </StoreFeaturesProvider>
  );
}
