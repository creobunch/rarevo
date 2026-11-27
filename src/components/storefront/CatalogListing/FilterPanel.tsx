"use client";

import React, { useEffect, useRef } from "react";

/**
 * The filter rail as a <details>: collapsed on phones, so the products are
 * the first thing a shopper sees, and opened on desktop, where it is a
 * permanent sidebar. Closed in the server HTML; opened after hydration on
 * wide screens. Without JavaScript it still works as an accordion.
 */
export function FilterPanel({ className, children }: { className: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && window.matchMedia("(min-width: 1024px)").matches) ref.current.open = true;
  }, []);
  return (
    <details ref={ref} className={className}>
      {children}
    </details>
  );
}
