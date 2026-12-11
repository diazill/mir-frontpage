"use client";

import { track } from "@/lib/analytics";
import { toggleFavorite, useIsFavorite } from "@/lib/favorites";
import { HeartIcon } from "./icons";

/** Heart toggle for a product page. Saved favorites live under /favorit. */
export default function FavoriteButton({ productId, title }: { productId: string; title: string }) {
  const saved = useIsFavorite(productId);

  return (
    <button
      aria-label={saved ? `Hapus ${title} dari favorit` : `Simpan ${title} ke favorit`}
      aria-pressed={saved}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors active:scale-95 ${
        saved
          ? "border-accent/40 bg-accent/10 text-accent"
          : "border-line text-ink-soft hover:border-line-strong hover:text-accent"
      }`}
      onClick={() => {
        if (toggleFavorite(productId)) track("favorit", { produk: title });
      }}
      title={saved ? "Tersimpan di favorit" : "Simpan ke favorit"}
      type="button"
    >
      <HeartIcon className="h-5 w-5" filled={saved} />
    </button>
  );
}
