"use client";

import Link from "next/link";
import { useEffect } from "react";

// Unexpected errors while rendering a page. Header and footer stay in place
// because this sits inside the root layout.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="bg-canvas px-4 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <p className="text-sm font-semibold text-accent">Terjadi gangguan</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Halaman ini gagal dimuat</h1>
        <p className="mt-3 text-base leading-7 text-body">
          Biasanya karena koneksi atau server sedang sibuk. Coba muat ulang sebentar lagi.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            className="inline-flex min-h-12 items-center rounded-full bg-brand px-6 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
            onClick={() => retry()}
            type="button"
          >
            Coba lagi
          </button>
          <Link
            className="inline-flex min-h-12 items-center rounded-full border border-line-strong px-6 text-sm font-semibold text-ink transition-colors hover:bg-surface"
            href="/"
          >
            Ke beranda
          </Link>
        </div>
      </div>
    </section>
  );
}
