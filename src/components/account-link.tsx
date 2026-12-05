"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import CartSync from "./cart-sync";
import { UserIcon } from "./icons";

const linkClassName =
  "flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-brand-tint hover:text-brand";

// Reads the non-secret `mir_signed_in` marker in the browser, so the header
// stays static and every page can still be prerendered. The token itself is
// httpOnly and checked by /akun and the API routes.
function readSignedIn() {
  return document.cookie.split("; ").some((part) => part === "mir_signed_in=1");
}

// Sign-in and sign-out happen through client-side navigation, which does not
// re-render the layout, so the marker is re-read every second and on focus.
function subscribe(onChange: () => void) {
  const intervalId = window.setInterval(onChange, 1000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(intervalId);
    window.removeEventListener("focus", onChange);
  };
}

export default function AccountLink() {
  // null on the server and during hydration: render a neutral icon link.
  const signedIn = useSyncExternalStore(subscribe, readSignedIn, () => null);

  return (
    <>
      <Link
        aria-label={signedIn === false ? "Masuk atau daftar" : "Akun saya"}
        className={linkClassName}
        href={signedIn === false ? "/masuk" : "/akun"}
      >
        <UserIcon />
        {signedIn !== null && <span className="hidden sm:inline">{signedIn ? "Akun" : "Masuk"}</span>}
      </Link>
      <CartSync signedIn={signedIn === true} />
    </>
  );
}
