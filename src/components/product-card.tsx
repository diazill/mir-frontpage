"use client";

import { canOptimize } from "@/lib/images";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
// Type-only import: the server-only catalog module is not bundled here.
import type { StorefrontProduct } from "@/lib/catalog";
import { track } from "@/lib/analytics";
import { addToCart, MAX_QUANTITY, setCartQuantity, useCart } from "@/lib/cart";
import { formatPrice, formatWeight } from "@/lib/format";
import { CheckIcon, ImageIcon, MinusIcon, PlusIcon, TrashIcon } from "./icons";

export type ProductCardData = Pick<
  StorefrontProduct,
  "id" | "slug" | "title" | "brand" | "category" | "weightGram" | "price" | "image" | "stockStatus" | "badge"
>;

/**
 * Before the product is in the cart: a full-width "+ Keranjang" button.
 * After: a stepper showing how many are in the cart, so shoppers can see at a
 * glance what they already picked and change it without opening the cart.
 */
function CartControl({ product, quantity }: { product: ProductCardData; quantity: number }) {
  if (quantity === 0) {
    return (
      <button
        aria-label={`Tambah ${product.title} ke keranjang`}
        className="relative z-10 flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-brand/30 bg-surface text-sm font-semibold text-brand-fg transition-colors hover:border-brand hover:bg-brand hover:text-white active:scale-[0.98]"
        onClick={() => {
          addToCart(product.id);
          track("tambah-keranjang", { produk: product.title, jumlah: 1, dari: "kartu" });
        }}
        type="button"
      >
        <PlusIcon className="h-4 w-4" />
        Keranjang
      </button>
    );
  }

  const stepClassName =
    "flex h-11 w-11 shrink-0 items-center justify-center text-white transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div
      aria-label={`${product.title} di keranjang`}
      className="relative z-10 flex min-h-11 w-full items-center justify-between overflow-hidden rounded-xl bg-brand"
      role="group"
    >
      <button
        aria-label={quantity === 1 ? `Hapus ${product.title} dari keranjang` : "Kurangi jumlah"}
        className={stepClassName}
        onClick={() => setCartQuantity(product.id, quantity - 1)}
        type="button"
      >
        {quantity === 1 ? <TrashIcon className="h-4 w-4" /> : <MinusIcon className="h-4 w-4" />}
      </button>
      <output aria-live="polite" className="min-w-0 text-center text-sm font-bold tabular-nums text-white">
        {quantity}
        <span className="sr-only"> di keranjang</span>
      </output>
      <button
        aria-label="Tambah jumlah"
        className={stepClassName}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => setCartQuantity(product.id, quantity + 1)}
        type="button"
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

/** `eager`: load the photo right away (cards in the first visible row). */
export default function ProductCard({ product, eager = false }: { product: ProductCardData; eager?: boolean }) {
  const href = `/produk/${product.slug}`;
  const inStock = product.stockStatus === "tersedia";
  const quantity = useCart()[product.id] ?? 0;

  return (
    <article
      className={`group relative flex min-w-0 flex-col rounded-2xl border bg-surface p-2.5 transition-[border-color,box-shadow] duration-200 hover:shadow-card sm:p-3 ${
        quantity > 0 ? "border-brand/50" : "border-line hover:border-line-strong"
      }`}
    >
      {/* Photo sits in its own tinted frame with padding, so packshots with
          white backgrounds and full-bleed photos both look intentional. */}
      <div className={`relative aspect-square overflow-hidden rounded-xl ${product.image ? "bg-photo" : "bg-canvas"}`}>
        {product.image ? (
          <Image
            alt=""
            className="h-full w-full object-contain p-2.5 mix-blend-multiply transition-transform duration-300 group-hover:scale-[1.04] sm:p-3"
            fetchPriority={eager ? "high" : undefined}
            height={800}
            loading={eager ? "eager" : undefined}
            sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 240px"
            src={product.image}
            unoptimized={!canOptimize(product.image)}
            width={800}
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-muted">
            <ImageIcon className="h-8 w-8" />
            Foto belum tersedia
          </div>
        )}
        {product.badge && (
          <span className="absolute left-2 top-2 rounded-md bg-brand px-2 py-1 text-xs font-semibold text-white">
            {product.badge}
          </span>
        )}
        {quantity > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-scrim/85 px-2 py-1 text-xs font-semibold tabular-nums text-white"
          >
            <CheckIcon className="h-3.5 w-3.5" />
            {quantity}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col px-1 pt-3">
        {/* Always rendered so titles line up across cards without a brand. */}
        <p className="min-h-4 truncate text-xs font-semibold leading-4 text-sage">
          {product.brand?.name}
        </p>
        {/* The title link's overlay makes the whole card clickable while the
            add button stays a separate target above it. */}
        <h3 className="mt-0.5 line-clamp-2 min-h-10 text-sm leading-5 text-ink">
          <Link className="after:absolute after:inset-0 after:rounded-2xl after:content-[''] hover:text-brand-fg" href={href}>
            {product.title}
          </Link>
        </h3>
        <p className="mt-2 text-lg font-bold tabular-nums leading-none text-ink">
          {formatPrice(product.price)}
        </p>
        <p className="mt-1.5 text-xs text-muted">
          {formatWeight(product.weightGram)}
          {product.category && ` · ${product.category.name}`}
        </p>
        <div className="mt-auto pt-3">
          {inStock ? (
            <CartControl product={product} quantity={quantity} />
          ) : (
            <p className="flex min-h-11 items-center justify-center rounded-xl bg-sand text-sm font-medium text-muted">
              Stok habis
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {children}
    </div>
  );
}

export function ProductGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div aria-hidden="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
      {Array.from({ length: count }, (_, index) => (
        <div className="rounded-2xl border border-line bg-surface p-2.5 sm:p-3" key={index}>
          <div className="aspect-square animate-pulse rounded-xl bg-sand" />
          <div className="space-y-2 px-1 pt-3">
            <div className="h-3 w-1/3 animate-pulse rounded bg-sand" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-sand" />
            <div className="h-5 w-1/2 animate-pulse rounded bg-sand" />
            <div className="mt-3 h-11 animate-pulse rounded-xl bg-sand" />
          </div>
        </div>
      ))}
    </div>
  );
}
