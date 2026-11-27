"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ShieldCheck } from "lucide-react";
import { postAuth } from "@/lib/auth/client";
import { Button } from "@/components/ui/button";
import { AuthShell } from "@/components/storefront/auth/AuthShell";
import {
  MIN_PASSWORD_LENGTH,
  PasswordField,
  ratePassword,
} from "@/components/storefront/auth/PasswordField";

type SessionState = "checking" | "ready" | "invalid";

/**
 * Choose a new password after following a recovery link.
 *
 * Two kinds of link land here:
 *   - MySQL accounts: /reset-password?token=... - the single-use token is sent
 *     with the new password.
 *   - Supabase accounts: the link goes through /auth/callback, which exchanges
 *     the one-time code for a recovery session and redirects here.
 * With neither a token nor a session the link was reused, expired or opened
 * directly, and no password change is offered.
 */
export default function ResetPasswordPage() {
  const [token, setToken] = useState<string | null>(null);
  const [sessionState, setSessionState] = useState<SessionState>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;

    const linkToken = new URLSearchParams(window.location.search).get("token");
    if (linkToken) {
      setToken(linkToken);
      setSessionState("ready");
      return;
    }
    fetch("/api/auth/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => active && setSessionState(data?.signedIn ? "ready" : "invalid"))
      .catch(() => active && setSessionState("invalid"));

    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Your password needs at least ${MIN_PASSWORD_LENGTH} characters.`);
      return;
    }
    if (password !== confirmPassword) {
      setError("The two passwords do not match.");
      return;
    }
    if (ratePassword(password).score < 2) {
      setError("Please choose a stronger password — mix cases, numbers and symbols.");
      return;
    }

    setLoading(true);

    try {
      // The server ends every session afterwards, so the link can't be replayed
      // and the customer signs in deliberately with the new password.
      const result = await postAuth("reset-password", { token, password });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  if (sessionState === "checking") {
    return (
      <div className="px-4 py-24 text-center text-sm text-brand-muted-ink">Verifying your link…</div>
    );
  }

  if (sessionState === "invalid") {
    return (
      <AuthShell
        eyebrow="Link problem"
        title="This reset link is no longer valid"
        subtitle="Reset links work once and expire quickly, for your protection."
      >
        <div className="space-y-5 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-warning-surface text-brand-warning">
            <AlertCircle className="h-7 w-7" />
          </span>
          <p className="text-sm text-brand-muted-ink">Request a new link and try again.</p>
          <Link href="/forgot-password" className="inline-block">
            <Button size="sm">Request a new link</Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell eyebrow="All set" title="Password updated" subtitle="You can now sign in.">
        <div className="space-y-5 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-success/10 text-brand-primary">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <p className="text-sm text-brand-muted-ink">
            For safety we signed you out everywhere. Sign in with your new password to continue.
          </p>
          <Link href="/login?notice=Your%20password%20was%20updated." className="inline-block">
            <Button size="sm">Go to sign in</Button>
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Choose a new password"
      subtitle="Pick something you have not used on another site."
    >
      {error && (
        <div
          role="alert"
          className="mb-5 flex gap-2 rounded-brand border border-brand-danger-border bg-brand-danger-surface p-3 text-sm text-brand-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <PasswordField
          name="password"
          label="New password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
          showStrength
          required
        />

        <PasswordField
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          placeholder="Repeat your new password"
          error={
            confirmPassword && confirmPassword !== password ? "Passwords do not match" : undefined
          }
          required
        />

        <Button type="submit" size="lg" isLoading={loading} className="w-full">
          <ShieldCheck className="h-4 w-4" /> Update password
        </Button>
      </form>
    </AuthShell>
  );
}
