"use client";

import Link from "next/link";
import { useFavorites } from "@/lib/favorites";
import { HeartIcon } from "./icons";

/** Header shortcut to /favorit; the count only shows once something is saved. */
export default function FavoritesIndicator() {
  const count = useFavorites().length;

  return (
    <Link
      aria-label={count > 0 ? `Favorit, ${count} produk` : "Favorit"}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-brand-tint hover:text-accent"
      href="/favorit"
    >
      <HeartIcon />
      {count > 0 && (
        <span
          aria-hidden="true"
          className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-fill px-1 text-xs font-semibold tabular-nums text-white"
        >
          {count}
        </span>
      )}
    </Link>
  );
}
