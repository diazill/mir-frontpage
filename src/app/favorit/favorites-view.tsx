"use client";

import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import ProductCard, { ProductGrid, ProductGridSkeleton } from "@/components/product-card";
import { removeFavorite, useFavorites } from "@/lib/favorites";
import { useClientReady } from "@/lib/id-list-store";
import { toProductCard, useProductLookup } from "@/lib/use-product-lookup";

export default function FavoritesView() {
  const ready = useClientReady();
  const favorites = useFavorites();
  const key = favorites.join(",");
  const { items, loading, failed, retry } = useProductLookup(favorites);

  if (!ready || loading) return <ProductGridSkeleton count={5} />;

  if (!key) {
    return (
      <div className="rounded-3xl border border-line bg-surface px-6 py-12 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent/10 text-accent">
          <HeartIcon className="h-7 w-7" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-ink">Belum ada produk favorit</h2>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-body">
          Tekan ikon hati di halaman produk untuk menyimpannya di sini, supaya gampang dicari lagi.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
          href="/produk"
        >
          Lihat produk
        </Link>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="rounded-3xl border border-line bg-surface px-6 py-10 text-center">
        <p className="text-sm text-body">Daftar favorit belum bisa dimuat. Coba lagi sebentar lagi.</p>
        <button
          className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
          onClick={retry}
          type="button"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted">{items.length} produk disimpan</p>
      <ProductGrid>
        {items.map(({ id, product }) => (
          <div className="flex min-w-0 flex-col gap-2" key={id}>
            <ProductCard product={toProductCard(product)} />
            <button
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl text-sm font-medium text-muted transition-colors hover:bg-surface hover:text-danger"
              onClick={() => removeFavorite(id)}
              type="button"
            >
              <HeartIcon className="h-4 w-4" filled />
              Hapus dari favorit
            </button>
          </div>
        ))}
      </ProductGrid>
    </>
  );
}
