"use client";

import { useEffect } from "react";
import { getCartSnapshot, replaceCart, subscribeCart } from "@/lib/cart";

const SAVE_DELAY_MS = 800;

// Set when signing out, so clearing the browser cart is not saved to the
// account (which would empty the customer's saved cart).
let paused = false;

/** Stops saving cart changes to the account until the next page load. */
export function stopCartSync() {
  paused = true;
}

/**
 * While signed in, keeps the browser cart and the account cart the same:
 * loads the account cart once (it already includes the guest cart, merged at
 * sign-in), then saves every change after a short pause.
 */
export default function CartSync({ signedIn }: { signedIn: boolean }) {
  useEffect(() => {
    if (!signedIn) return;
    // A new signed-in session (also after signing out and in without a reload).
    paused = false;
    let cancelled = false;
    let lastSaved = "";
    let timer: number | undefined;

    async function load() {
      const response = await fetch("/api/akun/keranjang", { cache: "no-store" }).catch(() => null);
      if (!response?.ok || cancelled) return;
      const { cart } = (await response.json()) as { cart: Record<string, number> };
      lastSaved = JSON.stringify(cart);
      replaceCart(cart);
    }

    function scheduleSave() {
      window.clearTimeout(timer);
      if (paused) return;
      timer = window.setTimeout(async () => {
        const current = JSON.stringify(getCartSnapshot());
        if (paused || current === lastSaved) return;
        const response = await fetch("/api/akun/keranjang", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cart: getCartSnapshot() }),
        }).catch(() => null);
        if (response?.ok) lastSaved = current;
      }, SAVE_DELAY_MS);
    }

    load();
    const unsubscribe = subscribeCart(scheduleSave);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [signedIn]);

  return null;
}
