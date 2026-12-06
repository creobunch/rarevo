"use client";

import React, { useMemo, useState } from "react";
import { CalendarCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const TIME_SLOTS = ["Morning", "Afternoon", "Evening"];
const INTERESTS = ["Living room", "Bedroom", "Dining", "Workspace", "Decor & lighting", "A whole home", "The members' collection"];

const fieldClass =
  "block w-full rounded-brand border border-brand-border-strong bg-white px-3.5 py-2.5 text-sm text-brand-ink placeholder-brand-faint-ink hover:border-brand-ink focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary";
const labelClass = "block text-xs font-semibold uppercase tracking-wider text-brand-muted-ink";

/** Today in the visitor's own time zone, as YYYY-MM-DD for <input type="date" min>. */
function localToday(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/**
 * Request a private showroom visit. The request lands in Admin > Enquiries &
 * Visits (and the staff inbox by email); the team confirms the time with the
 * customer, so the success message never claims the slot is booked.
 */
export function VisitForm({
  defaultName,
  defaultEmail,
  defaultPhone,
  defaultInterest,
}: {
  defaultName?: string;
  defaultEmail?: string;
  defaultPhone?: string;
  defaultInterest?: string;
}) {
  const [status, setStatus] = useState<"idle" | "saving" | "done">("idle");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const today = useMemo(localToday, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (key: string) => String(form.get(key) ?? "").trim() || undefined;

    const errors: Record<string, string> = {};
    if (!value("visitDate")) errors.visitDate = "Choose a date for your visit";
    else if (value("visitDate")! < today) errors.visitDate = "Choose a date from today onwards";
    if (!value("phone")) errors.phone = "Enter a phone number so we can confirm your visit";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    const interest = value("interest");
    const notes = value("message");
    setStatus("saving");
    setError("");
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "visit",
          name: value("name"),
          email: value("email"),
          phone: value("phone"),
          visitDate: value("visitDate"),
          visitTime: value("visitTime"),
          message: [interest ? `Interested in: ${interest}` : null, value("guests") ? `Guests: ${value("guests")}` : null, notes]
            .filter(Boolean)
            .join("\n"),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) {
        setError(payload?.error?.message || "Could not send your request. Please try again.");
        setStatus("idle");
        return;
      }
      setStatus("done");
    } catch {
      setError("Network problem. Please try again.");
      setStatus("idle");
    }
  };

  if (status === "done") {
    return (
      <div role="status" className="space-y-3 rounded-brand-xl border border-brand-border bg-brand-tint p-8 text-center">
        <CheckCircle2 className="mx-auto h-9 w-9 text-brand-primary" aria-hidden="true" />
        <p className="font-heading text-2xl font-medium text-brand-ink">Request received</p>
        <p className="mx-auto max-w-sm text-sm leading-relaxed text-brand-muted-ink">
          Thank you. Our team will call or message you to confirm your private visit.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input id="visit-name" name="name" label="Your name" autoComplete="name" required maxLength={120} defaultValue={defaultName} />
        <Input
          id="visit-phone"
          name="phone"
          type="tel"
          label="Phone / WhatsApp"
          autoComplete="tel"
          inputMode="tel"
          required
          maxLength={40}
          placeholder="+91 98765 43210"
          defaultValue={defaultPhone}
          error={fieldErrors.phone}
        />
        <div className="sm:col-span-2">
          <Input
            id="visit-email"
            name="email"
            type="email"
            label="Email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
            defaultValue={defaultEmail}
          />
        </div>
        <Input
          id="visit-date"
          name="visitDate"
          type="date"
          label="Preferred date"
          min={today}
          required
          error={fieldErrors.visitDate}
        />
        <div className="space-y-1.5">
          <label htmlFor="visit-time" className={labelClass}>
            Preferred time
          </label>
          <select id="visit-time" name="visitTime" className={fieldClass} defaultValue="Morning">
            {TIME_SLOTS.map((slot) => (
              <option key={slot}>{slot}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="visit-interest" className={labelClass}>
            I am interested in
          </label>
          <select id="visit-interest" name="interest" className={fieldClass} defaultValue={defaultInterest ?? ""}>
            <option value="">Anything, I am browsing</option>
            {INTERESTS.map((interest) => (
              <option key={interest}>{interest}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="visit-guests" className={labelClass}>
            Guests
          </label>
          <select id="visit-guests" name="guests" className={fieldClass} defaultValue="2">
            {["1", "2", "3", "4", "5+"].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="visit-message" className={labelClass}>
          Anything we should prepare? (optional)
        </label>
        <textarea
          id="visit-message"
          name="message"
          rows={4}
          maxLength={3000}
          placeholder="Pieces you would like to see, room sizes, fabrics or finishes"
          className={`${fieldClass} p-3`}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-brand-danger">
          {error}
        </p>
      )}
      <Button type="submit" isLoading={status === "saving"} className="w-full gap-2 sm:w-auto">
        <CalendarCheck className="h-4 w-4" aria-hidden="true" /> Request my visit
      </Button>
      <p className="text-xs text-brand-faint-ink">
        This is a request, not a confirmed booking: we will contact you to confirm the time.
      </p>
    </form>
  );
}
