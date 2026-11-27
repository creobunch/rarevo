"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PasswordField, MIN_PASSWORD_LENGTH } from "@/components/storefront/auth/PasswordField";

/**
 * After a guest checkout: turn the details just typed into an account with a
 * single field. The order this browser placed is attached server-side on
 * sign-up (see OrderClaimService), so there is nothing to "find" later. If the
 * email already has an account, signing in does the same.
 */
export function SaveOrderToAccount({ email, name }: { email: string; name: string }) {
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "saving" | "exists" | "done">("idle");
  const [error, setError] = useState("");

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    setState("saving");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name || email.split("@")[0], email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 409) return setState("exists");
      if (!res.ok || !data.success) throw new Error(data.error?.message || "Could not create your account.");
      setState("done");
      window.location.assign("/account/orders");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  };

  if (state === "exists") {
    return (
      <div className="rounded-brand-xl border border-brand-border bg-white p-5 sm:p-6 text-sm">
        <p className="font-semibold text-brand-ink">You already have an account with {email}.</p>
        <p className="mt-1 text-brand-muted-ink">Sign in and this order is added to it automatically.</p>
        <Link href="/login?redirectTo=/account/orders" className="mt-4 inline-block">
          <Button variant="primary" size="md">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-brand-xl border border-brand-border bg-white p-5 sm:p-6 space-y-4">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand-primary">
          <UserPlus className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-bold text-brand-ink">Save this order to an account (optional)</h2>
          <p className="mt-1 text-xs text-brand-muted-ink leading-relaxed">
            No need to. You can always track it with your order number and email. If you&apos;d like your orders in
            one place and a faster checkout next time, just choose a password for <strong className="text-brand-ink break-all">{email}</strong>.
          </p>
        </div>
      </div>
      <PasswordField
        label="Choose a password"
        name="new-password"
        autoComplete="new-password"
        showStrength
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={error || undefined}
      />
      <Button type="submit" variant="primary" size="md" disabled={state !== "idle"} className="w-full sm:w-auto gap-2">
        {state === "done" ? <CheckCircle2 className="h-4 w-4" /> : null}
        {state === "saving" ? "Creating your account…" : state === "done" ? "Done" : "Create account & save order"}
      </Button>
    </form>
  );
}
