"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** A coupon code with a button that copies it, confirming for two seconds. */
export function CopyCode({ code, className = "" }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch {
          // Clipboard blocked (insecure context, permissions): the code stays visible to copy by hand.
        }
      }}
      className={`inline-flex items-center gap-2 rounded-full border-2 border-dashed px-4 py-2 font-mono text-sm font-semibold tracking-[0.18em] transition-colors ${className}`}
      aria-label={copied ? `Code ${code} copied` : `Copy code ${code}`}
    >
      {code}
      {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      <span aria-live="polite" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </button>
  );
}
