import Link from "next/link";
import type { ReactNode } from "react";
import Breadcrumb from "./breadcrumb";

export type LegalSection = { id: string; title: string; body: ReactNode };

/**
 * Shared layout for the privacy policy and terms: a contents list, then
 * numbered sections with anchors so a WhatsApp reply can link to one part.
 */
export default function LegalPage({
  title,
  intro,
  updated,
  sections,
  related,
}: {
  title: string;
  intro: ReactNode;
  /** Shown as "Berlaku sejak …", e.g. "11 Desember 2026". */
  updated: string;
  sections: LegalSection[];
  related: { href: string; label: string };
}) {
  return (
    <section className="bg-canvas px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: title }]} />
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Berlaku sejak {updated}</p>
        <div className="mt-6 space-y-4 text-base leading-7 text-body">{intro}</div>

        <nav aria-labelledby="daftar-isi" className="mt-8 rounded-2xl border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-sm font-bold text-ink" id="daftar-isi">
            Isi halaman
          </h2>
          <ol className="mt-3 grid gap-1 text-sm sm:grid-cols-2">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a className="inline-flex min-h-10 items-center text-brand-fg hover:underline" href={`#${section.id}`}>
                  {index + 1}. {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {sections.map((section, index) => (
            <section aria-labelledby={`${section.id}-judul`} id={section.id} key={section.id}>
              <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl" id={`${section.id}-judul`}>
                {index + 1}. {section.title}
              </h2>
              <div className="legal-prose mt-3 space-y-3 text-base leading-7 text-body">{section.body}</div>
            </section>
          ))}
        </div>

        <p className="mt-12 border-t border-line pt-6 text-sm text-body">
          Baca juga:{" "}
          <Link className="font-semibold text-brand-fg hover:underline" href={related.href}>
            {related.label}
          </Link>
        </p>
      </div>
    </section>
  );
}
