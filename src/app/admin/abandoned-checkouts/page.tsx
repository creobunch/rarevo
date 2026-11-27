import React from "react";
import { CheckoutLeadService, LEAD_STATUSES } from "@/services/checkout-lead.service";
import type { CheckoutLeadStatus } from "@/types/database";
import { getCountryFormat, getDefaultCountry } from "@/lib/config/regions";
import { getStoreDisplayName } from "@/lib/config/store.config";
import { LeadsBoard } from "./LeadsBoard";

/**
 * Checkouts that stalled: who started, what they typed, what was in the bag.
 * Staff call or WhatsApp them from here and mark the outcome.
 */
export default async function AbandonedCheckoutsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const params = await searchParams;
  const filter = (LEAD_STATUSES as string[]).includes(params.status ?? "")
    ? (params.status as CheckoutLeadStatus)
    : params.status === "all"
    ? undefined
    : "open";

  let leads: Awaited<ReturnType<typeof CheckoutLeadService.list>> = [];
  let loadError: string | null = null;
  try {
    leads = await CheckoutLeadService.list(filter);
  } catch (error) {
    console.error("[admin] checkout leads:", error);
    loadError = "Could not load abandoned checkouts. Check the database connection.";
  }

  return (
    <LeadsBoard
      leads={leads}
      filter={filter ?? "all"}
      loadError={loadError}
      storeName={getStoreDisplayName()}
      defaultDialCode={getDefaultCountry().dialCode}
      dialCodes={Object.fromEntries(
        leads
          .map((lead) => lead.address?.country)
          .filter((c): c is string => Boolean(c))
          .map((country) => [country, getCountryFormat(country).dialCode])
      )}
    />
  );
}
