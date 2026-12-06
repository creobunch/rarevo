"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, Sparkles, X } from "lucide-react";

interface Turn {
  role: "user" | "assistant";
  text: string;
}

export interface ShoppingAssistantProps {
  storeName: string;
  /** Hand-off to a human, when the store has WhatsApp. */
  whatsappHref?: string;
  /** Suggested first questions, shown before the conversation starts. */
  starters: string[];
}

const STORAGE_KEY = "assistant-chat";

/**
 * Renders the assistant's reply: plain text with markdown links and bold.
 * Only same-site paths and https links become anchors; everything else is
 * text, so a reply can never inject markup.
 */
function Reply({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\]\([^)\s]+\)|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, index) => {
        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
        if (link) {
          const [, label, href] = link;
          if (href.startsWith("/") && !href.startsWith("//")) {
            return (
              <Link key={index} href={href} className="font-medium text-brand-primary underline underline-offset-2">
                {label}
              </Link>
            );
          }
          if (href.startsWith("https://")) {
            return (
              <a key={index} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-primary underline underline-offset-2">
                {label}
              </a>
            );
          }
          return <React.Fragment key={index}>{label}</React.Fragment>;
        }
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        if (bold) return <strong key={index}>{bold[1]}</strong>;
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </>
  );
}

/**
 * Floating shopping assistant: finds a signature scent, answers questions
 * about products and the store, and hands off to WhatsApp for a human.
 * The conversation is kept for the browser session only.
 */
export function ShoppingAssistant({ storeName, whatsappHref, starters }: ShoppingAssistantProps) {
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) setTurns(JSON.parse(saved));
    } catch {
      /* storage unavailable: start fresh */
    }
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns.slice(-30)));
    } catch {
      /* ignore */
    }
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, busy]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || busy) return;
    const next = [...turns, { role: "user" as const, text: message.slice(0, 1500) }];
    setTurns(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-20) }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.success) throw new Error(payload?.error?.message || "Please try again.");
      setTurns([...next, { role: "assistant", text: String(payload.reply || "") }]);
    } catch (e) {
      setError((e as Error).message || "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="fixed bottom-[108px] right-4 z-40 flex items-center gap-2 rounded-full bg-brand-primary px-4 py-3 text-sm font-medium text-white shadow-lift transition hover:bg-brand-primary-hover lg:bottom-6 lg:right-6"
          aria-label="Open the shopping helper chat"
        >
          <Sparkles className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">Need help?</span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label={`${storeName} scent advisor`}
          className="fixed inset-x-0 bottom-0 z-50 flex h-[85dvh] flex-col overflow-hidden rounded-t-brand-xl border border-brand-border bg-brand-surface shadow-float sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[600px] sm:max-h-[calc(100dvh-3rem)] sm:w-[400px] sm:rounded-brand-xl"
        >
          <div className="flex items-center justify-between gap-3 bg-brand-secondary px-4 py-3 text-brand-ivory">
            <div className="min-w-0">
              <p className="font-medium">Shopping helper</p>
              <p className="truncate text-xs opacity-85">Ask about sizes, styles, delivery</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-1.5 hover:bg-white/15">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <div className="max-w-[88%] rounded-brand-lg bg-brand-subtle px-3 py-2 text-brand-ink">
              Hi! I can help you find a fragrance you&apos;ll love, compare scents, or answer questions about {storeName}.
              What are you looking for?
            </div>
            {turns.length === 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {starters.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void send(starter)}
                    className="rounded-full border border-brand-border px-3 py-1.5 text-xs text-brand-ink hover:border-brand-primary hover:text-brand-primary"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}
            {turns.map((turn, index) => (
              <div
                key={index}
                className={`max-w-[88%] whitespace-pre-line rounded-brand-lg px-3 py-2 ${
                  turn.role === "user" ? "ml-auto bg-brand-primary text-white" : "bg-brand-subtle text-brand-ink"
                }`}
              >
                {turn.role === "assistant" ? <Reply text={turn.text} /> : turn.text}
              </div>
            ))}
            {busy && (
              <div className="w-fit rounded-brand-lg bg-brand-subtle px-3 py-2 text-brand-muted-ink" aria-label="Typing">
                <span className="inline-flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:120ms]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-current [animation-delay:240ms]" />
                </span>
              </div>
            )}
            {error && <p role="alert" className="text-xs text-brand-danger">{error}</p>}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send(draft);
            }}
            className="border-t border-brand-border p-3"
          >
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void send(draft);
                  }
                }}
                rows={1}
                maxLength={1500}
                placeholder="Type your question…"
                aria-label="Your message"
                className="max-h-28 min-h-[42px] flex-1 resize-none rounded-brand border border-brand-border-strong bg-white px-3 py-2.5 text-sm focus:border-brand-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !draft.trim()}
                aria-label="Send"
                className="flex h-[42px] w-[42px] items-center justify-center rounded-full bg-brand-primary text-white disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-brand-muted-ink hover:text-brand-primary"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" /> Prefer a person? Chat on WhatsApp
              </a>
            )}
          </form>
        </div>
      )}
    </>
  );
}
