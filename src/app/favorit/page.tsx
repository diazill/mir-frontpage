import type { Metadata } from "next";
import Breadcrumb from "@/components/breadcrumb";
import FavoritesView from "./favorites-view";

// Favorites live in the visitor's browser, so this page has nothing to index.
export const metadata: Metadata = {
  title: "Favorit",
  robots: { index: false, follow: true },
};

export default function FavoritesPage() {
  return (
    <section className="bg-canvas px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: "Favorit" }]} />
        <h1 className="mb-6 mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Favorit</h1>
        <FavoritesView />
      </div>
    </section>
  );
}
