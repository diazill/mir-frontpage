"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import AnimalMenu, { type NavCategory } from "./animal-menu";

const LINKS = [
  { href: "/produk", label: "Produk" },
  { href: "/brand", label: "Brand" },
  { href: "/tentang", label: "Tentang MIR" },
  { href: "/lokasi", label: "Lokasi & jam buka" },
  { href: "/kontak", label: "Kontak" },
] as const;

const linkClassName = "inline-flex min-h-10 items-center rounded-full px-2.5 transition-colors sm:px-3.5";
// Hover gets a light pill; the current page gets a solid one, so the two never look alike.
const idleClassName = "hover:bg-brand-tint hover:text-brand-fg";
const activeClassName = "bg-brand text-white";

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Renders without reading the URL; used as the Suspense fallback. */
export function MainNavLinks({
  categories,
  pathname,
}: {
  categories: NavCategory[];
  pathname: string | null;
}) {
  const [productLink, ...otherLinks] = LINKS;

  function renderLink({ href, label }: (typeof LINKS)[number]) {
    const active = isActive(pathname, href);
    return (
      <Link
        aria-current={active ? "page" : undefined}
        className={`${linkClassName} ${active ? activeClassName : idleClassName}`}
        href={href}
        key={href}
      >
        {label}
      </Link>
    );
  }

  return (
    <nav aria-label="Navigasi utama">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-0.5 gap-y-1 px-3 pb-2.5 text-sm font-semibold text-ink-soft sm:gap-x-2 sm:px-8">
        {renderLink(productLink)}
        <AnimalMenu
          categories={categories}
          className={`${linkClassName} ${
            isActive(pathname, "/kategori")
              ? activeClassName
              : `${idleClassName} aria-expanded:bg-brand-tint aria-expanded:text-brand-fg`
          }`}
        />
        {otherLinks.map(renderLink)}
      </div>
    </nav>
  );
}

export default function MainNav({ categories }: { categories: NavCategory[] }) {
  return <MainNavLinks categories={categories} pathname={usePathname()} />;
}
