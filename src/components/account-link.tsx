"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { logout } from "@/app/akun/actions";
import { clearCart } from "@/lib/cart";
import { useFavorites } from "@/lib/favorites";
import CartSync, { stopCartSync } from "./cart-sync";
import { ChevronDownIcon, HeartIcon, LockIcon, LogoutIcon, PinIcon, UserIcon } from "./icons";

const linkClassName =
  "flex h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-brand-tint hover:text-brand-fg";

const itemClassName =
  "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-ink transition-colors hover:bg-brand-tint hover:text-brand-fg";

function readCookie(name: string) {
  const part = document.cookie.split("; ").find((entry) => entry.startsWith(`${name}=`));
  if (!part) return null;
  try {
    return decodeURIComponent(part.slice(name.length + 1));
  } catch {
    return null;
  }
}

// The header reads two non-secret cookies in the browser, so it stays static
// and every page can still be prerendered: `mir_signed_in` and `mir_name`.
// The token itself is httpOnly and checked by /akun and the API routes.
// The snapshot is a string, so React compares it by value.
function readSession() {
  if (readCookie("mir_signed_in") !== "1") return "";
  return `1|${readCookie("mir_name") ?? ""}`;
}

// Sign-in and sign-out happen through client-side navigation, which does not
// re-render the layout, so the cookies are re-read every second and on focus.
function subscribe(onChange: () => void) {
  const intervalId = window.setInterval(onChange, 1000);
  window.addEventListener("focus", onChange);
  return () => {
    window.clearInterval(intervalId);
    window.removeEventListener("focus", onChange);
  };
}

/** Sessions from before the name cookie existed get it once from the server. */
let nameRequested = false;
function requestName() {
  if (nameRequested) return;
  nameRequested = true;
  fetch("/api/akun/saya").catch(() => {
    nameRequested = false;
  });
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold uppercase text-white"
    >
      {name ? name.trim().charAt(0) : <UserIcon className="h-4 w-4" />}
    </span>
  );
}

function AccountMenu({ name }: { name: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const favoriteCount = useFavorites().length;
  const firstName = name.trim().split(/\s+/)[0] ?? "";

  // Close on a click outside or Escape (focus goes back to the button).
  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="relative" ref={rootRef}>
      <button
        aria-controls={menuId}
        aria-expanded={open}
        aria-label={firstName ? `Menu akun ${firstName}` : "Menu akun"}
        className={`flex h-11 items-center gap-2 rounded-full pl-1.5 pr-2 text-sm font-semibold transition-colors sm:pr-3 ${
          open ? "bg-brand-tint text-brand-fg" : "text-ink-soft hover:bg-brand-tint hover:text-brand-fg"
        }`}
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        type="button"
      >
        <Avatar name={name} />
        <span className="hidden max-w-32 truncate sm:inline">{firstName || "Akun"}</span>
        <ChevronDownIcon className={`hidden h-4 w-4 transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          className="fixed inset-x-4 top-[3.75rem] z-40 origin-top-right sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 rounded-2xl border border-line bg-surface p-2 shadow-card animate-dialog-in"
          id={menuId}
        >
          <Link className="flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-canvas" href="/akun" onClick={close}>
            <Avatar name={name} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-ink">{name || "Akun saya"}</span>
              <span className="block text-xs text-muted">Lihat dan ubah profil</span>
            </span>
          </Link>

          <div className="my-1 h-px bg-line" />

          <nav aria-label="Menu akun">
            <Link className={itemClassName} href="/akun#profil" onClick={close}>
              <UserIcon className="h-5 w-5 text-muted" />
              Akun saya
            </Link>
            <Link className={itemClassName} href="/favorit" onClick={close}>
              <HeartIcon className="h-5 w-5 text-muted" />
              <span className="flex-1">Favorit</span>
              {favoriteCount > 0 && (
                <span className="rounded-full bg-canvas px-2 py-0.5 text-xs font-semibold tabular-nums text-muted">
                  {favoriteCount}
                </span>
              )}
            </Link>
            <Link className={itemClassName} href="/akun#alamat" onClick={close}>
              <PinIcon className="h-5 w-5 text-muted" />
              Alamat saya
            </Link>
            <Link className={itemClassName} href="/akun#keamanan" onClick={close}>
              <LockIcon className="h-5 w-5 text-muted" />
              Ubah kata sandi
            </Link>
          </nav>

          <div className="my-1 h-px bg-line" />

          {/* The browser cart is cleared after sync stops, so the account keeps its cart. */}
          <form
            action={logout}
            onSubmit={() => {
              stopCartSync();
              clearCart();
            }}
          >
            <button className={`${itemClassName} text-danger hover:bg-danger-tint hover:text-danger`} type="submit">
              <LogoutIcon className="h-5 w-5" />
              Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AccountLink() {
  // null on the server and during hydration: render a neutral icon link.
  const session = useSyncExternalStore<string | null>(subscribe, readSession, () => null);
  const signedIn = session === null ? null : session !== "";
  const name = session ? session.slice(2) : "";

  useEffect(() => {
    if (signedIn && !name) requestName();
  }, [signedIn, name]);

  return (
    <>
      {signedIn ? (
        <AccountMenu name={name} />
      ) : (
        <Link aria-label="Masuk atau daftar" className={linkClassName} href={signedIn === false ? "/masuk" : "/akun"}>
          <UserIcon />
          {signedIn === false && <span className="hidden sm:inline">Masuk</span>}
        </Link>
      )}
      <CartSync signedIn={signedIn === true} />
    </>
  );
}
