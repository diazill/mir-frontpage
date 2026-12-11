"use client";

import { canOptimize } from "@/lib/images";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { CartProduct } from "@/app/api/cart-products/route";
import { track } from "@/lib/analytics";
import {
  CartIcon,
  CheckIcon,
  ImageIcon,
  MinusIcon,
  PlusIcon,
  TrashIcon,
  WhatsAppIcon,
} from "@/components/icons";
import {
  addToCart,
  clearCart,
  MAX_QUANTITY,
  removeFromCart,
  setCartQuantity,
  useCart,
  useCartReady,
} from "@/lib/cart";
import { formatPrice, formatWeight } from "@/lib/format";
import { whatsappHref } from "@/lib/site";

type Lookup = { key: string; products: CartProduct[]; failed: boolean };
type Fulfilment = "ambil" | "antar";
type Toast = { id: number; message: string; undo: () => void };

const FULFILMENT_LABEL: Record<Fulfilment, string> = {
  ambil: "Ambil di toko",
  antar: "Minta diantar",
};

const TOAST_MS = 5000;
const TOAST_EXIT_MS = 160;

function buildOrderMessage({
  available,
  unavailable,
  subtotal,
  fulfilment,
  name,
  address,
  note,
}: {
  available: { product: CartProduct; quantity: number }[];
  unavailable: { product: CartProduct; quantity: number }[];
  subtotal: number;
  fulfilment: Fulfilment;
  name: string;
  address: string;
  note: string;
}) {
  const lines: string[] = [];
  if (available.length > 0) {
    lines.push("Halo MIR, saya mau pesan:");
    available.forEach(({ product, quantity }, index) => {
      lines.push(
        `${index + 1}. ${product.title} x${quantity} = ${formatPrice(product.price * quantity)}`,
      );
    });
    lines.push(`Perkiraan subtotal: ${formatPrice(subtotal)}`);
    if (unavailable.length > 0) lines.push("", "Tolong cek juga ketersediaan:");
  } else {
    lines.push("Halo MIR, apakah produk ini sudah tersedia lagi?");
  }
  for (const { product, quantity } of unavailable) lines.push(`- ${product.title} x${quantity}`);
  lines.push("", `Nama: ${name.trim()}`, `Cara terima: ${FULFILMENT_LABEL[fulfilment]}`);
  if (fulfilment === "antar") lines.push(`Alamat antar: ${address.trim()}`);
  if (note.trim()) lines.push(`Catatan: ${note.trim()}`);
  return lines.join("\n");
}

/**
 * Bottom toast with an undo action. It slides in, stays for five seconds, and
 * fades out (also when "Batalkan" is pressed) instead of vanishing.
 */
function UndoToast({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (leaving) {
      const exitId = window.setTimeout(onDone, TOAST_EXIT_MS);
      return () => window.clearTimeout(exitId);
    }
    const stayId = window.setTimeout(() => setLeaving(true), TOAST_MS);
    return () => window.clearTimeout(stayId);
  }, [leaving, onDone]);

  return (
    <div
      className={`fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-scrim py-2 pl-4 pr-2 text-sm text-white shadow-pop ${
        leaving ? "animate-toast-out" : "animate-toast-in"
      }`}
      role="status"
    >
      <TrashIcon className="h-4 w-4 shrink-0 text-white/70" />
      <span className="min-w-0 flex-1">{toast.message}</span>
      <button
        className="min-h-11 shrink-0 rounded-xl px-3 font-semibold text-accent-mark transition-colors hover:bg-white/10"
        onClick={() => {
          toast.undo();
          setLeaving(true);
        }}
        type="button"
      >
        Batalkan
      </button>
    </div>
  );
}

function QuantityStepper({
  id,
  title,
  quantity,
  onRemove,
}: {
  id: string;
  title: string;
  quantity: number;
  onRemove: () => void;
}) {
  const stepClassName =
    "flex h-11 w-11 items-center justify-center text-ink-soft transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div
      aria-label={`Jumlah ${title}`}
      className="inline-flex items-center overflow-hidden rounded-full border border-line-strong bg-surface"
      role="group"
    >
      <button
        aria-label={quantity === 1 ? `Hapus ${title} dari keranjang` : "Kurangi jumlah"}
        className={`${stepClassName} ${quantity === 1 ? "hover:text-danger" : ""}`}
        onClick={() => (quantity === 1 ? onRemove() : setCartQuantity(id, quantity - 1))}
        type="button"
      >
        {quantity === 1 ? <TrashIcon className="h-4 w-4" /> : <MinusIcon className="h-4 w-4" />}
      </button>
      <output aria-live="polite" className="min-w-9 text-center text-base font-bold tabular-nums text-ink">
        {quantity}
      </output>
      <button
        aria-label="Tambah jumlah"
        className={stepClassName}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => setCartQuantity(id, quantity + 1)}
        type="button"
      >
        <PlusIcon className="h-4 w-4" />
      </button>
    </div>
  );
}

const fieldClassName =
  "mt-1.5 w-full rounded-xl border bg-surface px-3 text-base text-ink outline-none transition-colors placeholder:text-muted focus-visible:border-sage sm:text-sm";

/** `whatsapp` is the store number (digits) from `getStoreInfo()`. */
export default function CartView({ whatsapp }: { whatsapp: string }) {
  const ready = useCartReady();
  const cart = useCart();
  const ids = Object.keys(cart).sort();
  const key = ids.join(",");

  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [retry, setRetry] = useState(0);
  const [toast, setToast] = useState<Toast | null>(null);
  const [fulfilment, setFulfilment] = useState<Fulfilment>("ambil");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const clearDialogRef = useRef<HTMLDialogElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);
  const nameId = useId();
  const addressId = useId();
  const noteId = useId();
  const clearTitleId = useId();

  // Prices and stock are looked up again from Laravel, never trusted from
  // what the browser stored.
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

  // Keep the last good lookup on screen while a quantity change refetches.
  const products = lookup?.products ?? [];
  // The cart may hold ids or slugs; index by both.
  const byId = new Map(products.flatMap((product) => [[product.id, product], [product.slug, product]] as const));
  const isLoading = Boolean(key) && lookup?.key !== key && !lookup;
  const lookupFailed = lookup?.key === key && lookup.failed;

  const lines = ids.map((id) => ({ id, quantity: cart[id], product: byId.get(id) }));
  const known = lines.filter(
    (line): line is { id: string; quantity: number; product: CartProduct } => Boolean(line.product),
  );
  const available = known.filter(({ product }) => product.stockStatus === "tersedia");
  const unavailable = known.filter(({ product }) => product.stockStatus !== "tersedia");
  const missing = lookup?.key === key && !lookup.failed ? lines.filter((line) => !line.product) : [];
  const subtotal = available.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
  const itemCount = available.reduce((sum, { quantity }) => sum + quantity, 0);

  // Stable so the toast's timer is not restarted by every re-render.
  const dismissToast = useCallback(() => setToast(null), []);

  function showToast(message: string, undo: () => void) {
    // A new id remounts the toast, restarting its timer and entrance.
    setToast((previous) => ({ id: (previous?.id ?? 0) + 1, message, undo }));
  }

  function removeLine(id: string, title: string, quantity: number) {
    removeFromCart(id);
    showToast(`${title} dihapus dari keranjang.`, () => addToCart(id, quantity));
  }

  function clearAll() {
    const snapshot = { ...cart };
    clearCart();
    clearDialogRef.current?.close();
    showToast("Keranjang dikosongkan.", () => {
      for (const [id, quantity] of Object.entries(snapshot)) addToCart(id, quantity);
    });
  }

  const errors = {
    name: name.trim().length < 2 ? "Tulis nama pemesan supaya tim MIR tahu pesanan ini milik siapa." : null,
    address:
      fulfilment === "antar" && address.trim().length < 10
        ? "Tulis alamat lengkap: jalan, nomor rumah, dan desa atau kelurahan."
        : null,
  };
  const nameError = showErrors ? errors.name : null;
  const addressError = showErrors ? errors.address : null;

  const toastElement = toast && <UndoToast key={toast.id} onDone={dismissToast} toast={toast} />;

  if (!ready || isLoading) {
    return (
      <p className="rounded-2xl border border-line bg-surface px-6 py-10 text-center text-sm text-muted" role="status">
        Memuat keranjang...
      </p>
    );
  }

  if (ids.length === 0) {
    return (
      <>
        <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-tint text-brand-fg">
            <CartIcon className="h-7 w-7" />
          </span>
          <p className="mt-4 text-lg font-semibold text-ink">Keranjangmu masih kosong</p>
          <p className="mt-1 text-sm text-muted">Pilih produk di katalog, lalu tekan tombol Keranjang.</p>
          <Link
            className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-brand px-6 text-sm font-semibold text-white hover:bg-brand-strong"
            href="/produk"
          >
            <PlusIcon className="h-4 w-4" />
            Pilih produk
          </Link>
        </div>
        {toastElement}
      </>
    );
  }

  const message = buildOrderMessage({ available, unavailable, subtotal, fulfilment, name, address, note });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8">
      <div className="min-w-0">
        {lookupFailed && (
          <div className="mb-4 rounded-2xl border border-notice-line bg-notice-tint p-4 text-sm text-notice" role="alert">
            Harga terbaru belum bisa dimuat.{" "}
            <button className="font-semibold text-brand-fg underline" onClick={() => setRetry((n) => n + 1)} type="button">
              Coba lagi
            </button>
          </div>
        )}

        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {lines.map(({ id, quantity, product }) => {
            const inStock = product?.stockStatus === "tersedia";
            const title = product?.title ?? "Produk";
            return (
              <li className="flex gap-3 p-3 sm:gap-4 sm:p-4" key={id}>
                <div className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl sm:h-24 sm:w-24 ${product?.image ? "bg-photo" : "bg-canvas"}`}>
                  {product?.image ? (
                    <Image
                      alt=""
                      className="h-full w-full object-contain p-2 mix-blend-multiply"
                      height={96}
                      src={product.image}
                      unoptimized={!canOptimize(product.image)}
                      width={96}
                    />
                  ) : (
                    <ImageIcon className="h-7 w-7 text-muted" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      {product ? (
                        <>
                          {product.brand && <p className="text-xs font-semibold text-sage">{product.brand}</p>}
                          <Link className="line-clamp-2 text-sm font-medium text-ink hover:text-brand-fg" href={`/produk/${product.slug}`}>
                            {product.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted">
                            {formatWeight(product.weightGram)} · {formatPrice(product.price)} / pcs
                          </p>
                        </>
                      ) : missing.some((line) => line.id === id) ? (
                        <p className="text-sm font-medium text-muted">Produk ini sudah tidak ada di katalog.</p>
                      ) : (
                        <p className="text-sm text-muted">Memuat produk...</p>
                      )}
                    </div>
                    <button
                      aria-label={`Hapus ${title} dari keranjang`}
                      className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-tint hover:text-danger"
                      onClick={() => removeLine(id, title, quantity)}
                      type="button"
                    >
                      <TrashIcon className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <QuantityStepper
                      id={id}
                      onRemove={() => removeLine(id, title, quantity)}
                      quantity={quantity}
                      title={title}
                    />
                    {product &&
                      (inStock ? (
                        <p className="text-base font-bold tabular-nums text-ink">
                          {formatPrice(product.price * quantity)}
                        </p>
                      ) : (
                        <span className="rounded-full bg-danger-tint px-3 py-1 text-xs font-semibold text-danger">
                          Stok habis, akan ditanyakan
                        </span>
                      ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-sage transition-colors hover:bg-brand-tint hover:text-brand-fg"
            href="/produk"
          >
            <PlusIcon className="h-4 w-4" />
            Tambah produk lain
          </Link>
          <button
            className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-danger transition-colors hover:bg-danger-tint"
            onClick={() => clearDialogRef.current?.showModal()}
            type="button"
          >
            <TrashIcon className="h-4 w-4" />
            Kosongkan keranjang
          </button>
        </div>
      </div>

      <aside aria-labelledby="ringkasan" className="rounded-2xl border border-line bg-surface p-5 lg:sticky lg:top-40">
        <h2 className="text-lg font-semibold text-ink" id="ringkasan">
          Ringkasan pesanan
        </h2>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-body">Produk tersedia</dt>
            <dd className="tabular-nums text-ink">{itemCount} pcs</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-line pt-3">
            <dt className="font-semibold text-ink">Perkiraan subtotal</dt>
            <dd className="text-lg font-bold tabular-nums text-ink">{formatPrice(subtotal)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs leading-5 text-muted">
          Ini belum total final. Tim MIR akan mengonfirmasi harga, stok, dan biaya
          antar (kalau diantar) lewat WhatsApp.
        </p>

        <label className="mt-5 block text-sm font-semibold text-ink" htmlFor={nameId}>
          Nama pemesan <span className="text-danger">*</span>
        </label>
        <input
          aria-describedby={nameError ? `${nameId}-error` : undefined}
          aria-invalid={nameError ? true : undefined}
          aria-required="true"
          autoComplete="name"
          className={`${fieldClassName} h-11 ${nameError ? "border-danger" : "border-line-strong"}`}
          id={nameId}
          maxLength={60}
          onChange={(event) => setName(event.target.value)}
          ref={nameRef}
          value={name}
        />
        {nameError && (
          <p className="mt-1.5 text-sm text-danger" id={`${nameId}-error`}>
            {nameError}
          </p>
        )}

        <fieldset className="mt-5">
          <legend className="text-sm font-semibold text-ink">Cara terima</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(Object.keys(FULFILMENT_LABEL) as Fulfilment[]).map((value) => (
              <label
                className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-brand-fg ${
                  fulfilment === value ? "border-brand bg-brand-tint text-brand-fg" : "border-line text-body hover:bg-canvas"
                }`}
                key={value}
              >
                <input
                  checked={fulfilment === value}
                  className="sr-only"
                  name="fulfilment"
                  onChange={() => setFulfilment(value)}
                  type="radio"
                  value={value}
                />
                {fulfilment === value && <CheckIcon className="h-4 w-4" />}
                {FULFILMENT_LABEL[value]}
              </label>
            ))}
          </div>
        </fieldset>

        {fulfilment === "antar" && (
          <>
            <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={addressId}>
              Alamat antar <span className="text-danger">*</span>
            </label>
            <textarea
              aria-describedby={addressError ? `${addressId}-error` : undefined}
              aria-invalid={addressError ? true : undefined}
              aria-required="true"
              autoComplete="street-address"
              className={`${fieldClassName} py-2 ${addressError ? "border-danger" : "border-line-strong"}`}
              id={addressId}
              maxLength={300}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Jalan, nomor rumah, RT/RW, desa atau kelurahan, patokan"
              ref={addressRef}
              rows={3}
              value={address}
            />
            {addressError && (
              <p className="mt-1.5 text-sm text-danger" id={`${addressId}-error`}>
                {addressError}
              </p>
            )}
          </>
        )}

        <label className="mt-4 block text-sm font-semibold text-ink" htmlFor={noteId}>
          Catatan <span className="font-normal text-muted">(opsional)</span>
        </label>
        <textarea
          className={`${fieldClassName} border-line-strong py-2`}
          id={noteId}
          maxLength={300}
          onChange={(event) => setNote(event.target.value)}
          placeholder={fulfilment === "antar" ? "Contoh: antar setelah jam 4 sore" : "Contoh: ambil besok sore"}
          rows={2}
          value={note}
        />

        {known.length > 0 ? (
          <a
            className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
            href={whatsappHref(whatsapp, message)}
            onClick={(event) => {
              // Required fields are checked here; errors show under each field.
              if (errors.name || errors.address) {
                event.preventDefault();
                setShowErrors(true);
                (errors.name ? nameRef : addressRef).current?.focus();
                return;
              }
              track("pesan-whatsapp", { barang: itemCount, subtotal, cara: fulfilment });
            }}
            rel="noreferrer"
            target="_blank"
          >
            <WhatsAppIcon />
            {available.length > 0 ? "Kirim pesanan lewat WhatsApp" : "Tanya ketersediaan lewat WhatsApp"}
          </a>
        ) : (
          <p className="mt-5 rounded-xl bg-sand p-3 text-center text-sm text-muted">
            Belum ada produk yang bisa dipesan.
          </p>
        )}
        <p className="mt-3 text-xs leading-5 text-muted">
          Pesan berisi daftar produk di atas akan terbuka di WhatsApp. Kamu masih bisa
          mengubahnya sebelum mengirim.
        </p>
      </aside>

      <dialog
        aria-labelledby={clearTitleId}
        className="m-auto w-[min(100%-2rem,24rem)] rounded-2xl bg-surface p-0 text-ink shadow-pop backdrop:bg-scrim/40 open:animate-dialog-in"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        ref={clearDialogRef}
      >
        <div className="p-6">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-tint text-danger">
            <TrashIcon className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-lg font-semibold" id={clearTitleId}>
            Kosongkan keranjang?
          </h2>
          <p className="mt-1 text-sm leading-6 text-body">
            {ids.length} produk akan dihapus dari keranjang. Kamu masih bisa membatalkannya sesaat setelah ini.
          </p>
          <div className="mt-6 flex gap-3">
            <button
              className="min-h-11 flex-1 rounded-full border border-line-strong text-sm font-semibold text-ink-soft transition-colors hover:bg-canvas"
              onClick={() => clearDialogRef.current?.close()}
              type="button"
            >
              Batal
            </button>
            <button
              className="min-h-11 flex-1 rounded-full bg-danger text-sm font-semibold text-white transition-colors hover:bg-danger/90"
              onClick={clearAll}
              type="button"
            >
              Kosongkan
            </button>
          </div>
        </div>
      </dialog>

      {toastElement}
    </div>
  );
}
