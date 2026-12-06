"use client";

import { useEffect, useState } from "react";

export interface MembershipState {
  /** False until the server has answered. */
  loaded: boolean;
  signedIn: boolean;
  vip: boolean;
}

/**
 * Whether the visitor is a signed-in Rarevo VIP. Pages stay statically
 * cached for everyone, so membership is asked for in the browser; the cart
 * and checkout enforce it again on the server, which is the rule that counts.
 */
export function useMembership(enabled = true): MembershipState {
  const [state, setState] = useState<MembershipState>({ loaded: false, signedIn: false, vip: false });
  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch("/api/members/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setState({ loaded: true, signedIn: Boolean(data?.signedIn), vip: Boolean(data?.vip) });
      })
      .catch(() => {
        if (!cancelled) setState({ loaded: true, signedIn: false, vip: false });
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);
  return state;
}
