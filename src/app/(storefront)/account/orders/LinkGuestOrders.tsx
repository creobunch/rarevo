"use client";

import React, { useState } from "react";
import { MailCheck } from "lucide-react";

/**
 * "I ordered as a guest before making this account." Sends a link to the
 * account's email; opening it proves the inbox and adds those orders. The
 * reply never says whether any such orders exist.
 */
export function LinkGuestOrders({ outcome }: { outcome?: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  const linkedCount = outcome && /^\d+$/.test(outcome) ? Number(outcome) : null;

  const send = async () => {
    setState("sending");
    try {
      const res = await fetch("/api/account/orders/link", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error?.message || "Please try again later.");
      setState("sent");
    } catch (err) {
      setMessage((err as Error).message);
      setState("error");
    }
  };

  return (
    <div className="rounded-brand-xl border border-dashed border-brand-border bg-white p-4 sm:p-5 text-xs text-brand-muted-ink space-y-2">
      {linkedCount !== null && (
        <p role="status" className="rounded-brand bg-brand-success/10 p-2 font-semibold text-brand-ink">
          {linkedCount === 0
            ? "No guest orders were found for your email. They may already be in your account."
            : `${linkedCount} earlier order${linkedCount === 1 ? " was" : "s were"} added to your account.`}
        </p>
      )}
      {outcome === "invalid" && (
        <p role="alert" className="rounded-brand bg-brand-danger-surface p-2 font-semibold text-brand-danger">
          That link has expired or belongs to another account. Request a new one below.
        </p>
      )}
      <p>
        <span className="font-semibold text-brand-ink">Ordered as a guest before you had an account?</span> We&apos;ll
        email you a link. Open it while signed in and any orders placed with your email are added here.
      </p>
      {state === "sent" ? (
        <p className="flex items-center gap-2 font-semibold text-brand-ink">
          <MailCheck className="h-4 w-4 text-brand-primary" /> Check your inbox for the link.
        </p>
      ) : (
        <button
          type="button"
          onClick={send}
          disabled={state === "sending"}
          className="font-bold text-brand-primary underline-offset-2 hover:underline disabled:opacity-50"
        >
          {state === "sending" ? "Sending…" : "Email me a link to add them"}
        </button>
      )}
      {state === "error" && <p className="text-brand-danger">{message}</p>}
    </div>
  );
}
