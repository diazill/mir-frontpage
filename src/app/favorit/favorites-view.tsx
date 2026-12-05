"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HeartIcon } from "@/components/icons";
import ProductCard, { ProductGrid, ProductGridSkeleton, type ProductCardData } from "@/components/product-card";
import { useCartReady } from "@/lib/cart";
import { removeFavorite, useFavorites } from "@/lib/favorites";
import type { CartProduct } from "../api/cart-products/route";

type Lookup = { key: string; products: CartProduct[]; failed: boolean };

function toCard(product: CartProduct): ProductCardData {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    brand: product.brand ? { name: product.brand, slug: "", logoUrl: null } : null,
    category: null,
    weightGram: product.weightGram,
    price: product.price,
    image: product.image,
    stockStatus: product.stockStatus,
    badge: undefined,
  };
}

export default function FavoritesView() {
  const ready = useCartReady();
  const favorites = useFavorites();
  const key = favorites.join(",");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [retry, setRetry] = useState(0);

  // Prices and stock come from Laravel, never from what the browser stored.
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/cart-products?ids=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then(async (response) => {
        const data = (await response.json()) as { products?: CartProduct[] };
        setLookup({ key, products: data.products ?? [], failed: !response.ok });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLookup({ key, products: [], failed: true });
      });
    return () => controller.abort();
  }, [key, retry]);

  if (!ready || (key && !lookup)) return <ProductGridSkeleton count={5} />;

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

  if (lookup?.failed && lookup.key === key) {
    return (
      <div className="rounded-3xl border border-line bg-surface px-6 py-10 text-center">
        <p className="text-sm text-body">Daftar favorit belum bisa dimuat. Coba lagi sebentar lagi.</p>
        <button
          className="mt-4 inline-flex min-h-11 items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink transition-colors hover:bg-canvas"
          onClick={() => setRetry((count) => count + 1)}
          type="button"
        >
          Coba lagi
        </button>
      </div>
    );
  }

  // Index by id and slug; keep the order the shopper saved them in (newest first).
  const products = lookup?.products ?? [];
  const byKey = new Map(products.flatMap((product) => [[product.id, product], [product.slug, product]] as const));
  const items = favorites.flatMap((id) => {
    const product = byKey.get(id);
    return product ? [{ id, product }] : [];
  });

  return (
    <>
      <p className="mb-4 text-sm text-muted">{items.length} produk disimpan</p>
      <ProductGrid>
        {items.map(({ id, product }) => (
          <div className="flex min-w-0 flex-col gap-2" key={id}>
            <ProductCard product={toCard(product)} />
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
