import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, SearchIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Halaman tidak ditemukan" };

// Unknown URLs and notFound() (e.g. a product that was removed) land here.
export default function NotFound() {
  return (
    <section className="bg-canvas px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <Image alt="" className="h-28 w-28 -rotate-6" height={112} src="/images/animals/cat.svg" unoptimized width={112} />
        <p className="mt-6 text-sm font-semibold text-accent">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Halaman ini tidak ada</h1>
        <p className="mt-3 text-base leading-7 text-body">
          Mungkin tautannya salah ketik, atau produknya sudah tidak dijual. Coba cari produk yang kamu maksud.
        </p>

        <form action="/produk" className="mt-8 flex w-full max-w-md items-center gap-2 rounded-full border border-line-strong bg-surface p-1.5 focus-within:border-sage" role="search">
          <label className="sr-only" htmlFor="cari-404">
            Cari produk
          </label>
          <input
            className="h-10 min-w-0 flex-1 bg-transparent px-3 text-base text-ink outline-none placeholder:text-muted sm:text-sm"
            id="cari-404"
            maxLength={100}
            name="q"
            placeholder="Cari produk atau merek"
            type="search"
          />
          <button
            aria-label="Cari"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white transition-colors hover:bg-brand-strong"
            type="submit"
          >
            <SearchIcon className="h-5 w-5" />
          </button>
        </form>

        <div className="mt-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold">
          <Link className="inline-flex min-h-11 items-center gap-1.5 text-brand-fg hover:text-brand-fg-strong" href="/produk">
            Lihat semua produk
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
          <Link className="inline-flex min-h-11 items-center text-ink-soft hover:text-brand-fg" href="/">
            Ke beranda
          </Link>
        </div>
      </div>
    </section>
  );
}
