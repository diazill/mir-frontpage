"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { CartIcon, CheckIcon, MinusIcon, PlusIcon, WhatsAppIcon } from "@/components/icons";
import { track } from "@/lib/analytics";
import { addToCart, MAX_QUANTITY, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { whatsappHref } from "@/lib/site";

/** Keeps digits only (no minus, letters or decimals), at most three of them. */
function digitsOnly(value: string) {
  return value.replace(/\D/g, "").slice(0, 3);
}

/**
 * Quantity, subtotal, and the two actions. In-stock and sold-out products use
 * the same layout; when sold out the cart button stays in place but is
 * disabled and says why, and WhatsApp becomes the way to ask for restock.
 */
export default function ProductInquiry({
  productId,
  title,
  price,
  stockStatus,
  whatsapp,
}: {
  productId: string;
  title: string;
  price: number;
  stockStatus: "tersedia" | "habis";
  /** Store WhatsApp number (digits) from `getStoreInfo()`. */
  whatsapp: string;
}) {
  // Kept as text so the field can be briefly empty while typing.
  const [text, setText] = useState("1");
  const [capped, setCapped] = useState(false);
  const [addedCount, setAddedCount] = useState<number | null>(null);
  const inCart = useCart()[productId] ?? 0;
  const quantityId = useId();
  const inStock = stockStatus === "tersedia";

  const quantity = Math.min(MAX_QUANTITY, Math.max(1, Number(text) || 1));
  const message = inStock
    ? `Halo MIR, saya mau tanya soal ${title} (${quantity} pcs).`
    : `Halo MIR, kapan ${title} tersedia lagi? Saya butuh ${quantity} pcs.`;

  useEffect(() => {
    if (addedCount === null) return;
    const timeoutId = window.setTimeout(() => setAddedCount(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [addedCount]);

  function setQuantity(next: number) {
    setCapped(next > MAX_QUANTITY);
    setText(String(Math.min(MAX_QUANTITY, Math.max(1, next))));
  }

  const stepClassName =
    "flex h-11 w-11 shrink-0 items-center justify-center text-ink-soft transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40";
  const actionClassName =
    "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors";

  return (
    <div className="mt-7 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <label className="block text-sm font-semibold text-body" htmlFor={quantityId}>
            Jumlah
          </label>
          <div className="mt-2 inline-flex items-center overflow-hidden rounded-full border border-line-strong focus-within:border-sage">
            <button
              aria-label="Kurangi jumlah"
              className={stepClassName}
              disabled={quantity <= 1}
              onClick={() => setQuantity(quantity - 1)}
              type="button"
            >
              <MinusIcon className="h-4 w-4" />
            </button>
            <input
              aria-describedby={capped ? `${quantityId}-cap` : undefined}
              autoComplete="off"
              className="h-11 w-14 bg-transparent text-center text-base font-bold tabular-nums text-ink outline-none"
              id={quantityId}
              inputMode="numeric"
              onBlur={() => setQuantity(Number(text) || 1)}
              onChange={(event) => {
                const digits = digitsOnly(event.target.value);
                if (Number(digits) > MAX_QUANTITY) {
                  setQuantity(Number(digits));
                } else {
                  setCapped(false);
                  setText(digits);
                }
              }}
              onFocus={(event) => event.target.select()}
              pattern="[0-9]*"
              value={text}
            />
            <button
              aria-label="Tambah jumlah"
              className={stepClassName}
              disabled={quantity >= MAX_QUANTITY}
              onClick={() => setQuantity(quantity + 1)}
              type="button"
            >
              <PlusIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        {inStock && (
          <p className="text-right">
            <span className="block text-xs text-muted">Subtotal</span>
            <span className="text-xl font-bold tabular-nums text-ink">{formatPrice(price * quantity)}</span>
          </p>
        )}
      </div>

      {capped && (
        <p className="mt-2 text-sm text-muted" id={`${quantityId}-cap`}>
          Maksimal {MAX_QUANTITY} per produk. Untuk jumlah lebih banyak, tanyakan lewat WhatsApp.
        </p>
      )}
      {inCart > 0 && addedCount === null && (
        <p className="mt-2 text-sm text-muted">
          {inCart} sudah ada di{" "}
          <Link className="font-semibold text-brand-fg underline-offset-2 hover:underline" href="/keranjang">
            keranjang
          </Link>
          .
        </p>
      )}

      {/* Same size side by side; the cart stays the one solid (primary) action. */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button
          className={`${actionClassName} ${
            inStock ? "bg-brand text-white hover:bg-brand-strong" : "cursor-not-allowed bg-sand text-muted"
          }`}
          disabled={!inStock}
          onClick={() => {
            addToCart(productId, quantity);
            setAddedCount(quantity);
            track("tambah-keranjang", { produk: title, jumlah: quantity, dari: "detail" });
          }}
          type="button"
        >
          {inStock ? (
            <>
              <CartIcon />
              <span className="sm:hidden">Keranjang</span>
              <span className="hidden sm:inline">Tambah ke keranjang</span>
            </>
          ) : (
            "Stok habis"
          )}
        </button>
        <a
          className={`${actionClassName} border border-brand/40 bg-surface text-brand-fg hover:border-brand hover:bg-brand-tint`}
          href={whatsappHref(whatsapp, message)}
          onClick={() => track("tanya-whatsapp", { produk: title, stok: inStock ? "ada" : "habis" })}
          rel="noreferrer"
          target="_blank"
        >
          <WhatsAppIcon />
          {inStock ? (
            "Tanya penjual"
          ) : (
            <>
              <span className="sm:hidden">Tanya stok</span>
              <span className="hidden sm:inline">Tanya kapan tersedia</span>
            </>
          )}
        </a>
      </div>

      <div aria-live="polite">
        {addedCount !== null && (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-success-tint px-3 py-2 text-sm text-success animate-toast-in">
            <CheckIcon className="h-4 w-4" />
            {addedCount} pcs ditambahkan ke keranjang.
            <Link className="font-semibold underline" href="/keranjang">
              Lihat keranjang
            </Link>
          </p>
        )}
      </div>

      <p className="mt-3 text-sm leading-6 text-muted">
        {inStock
          ? "Kumpulkan produk di keranjang, lalu kirim pesanannya ke tim MIR lewat WhatsApp."
          : "Produk ini sedang habis. Tanyakan ke tim MIR kapan stoknya datang."}
      </p>
    </div>
  );
}
