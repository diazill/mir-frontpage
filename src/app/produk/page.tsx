import { Suspense } from "react";
import type { Metadata } from "next";
import Breadcrumb from "@/components/breadcrumb";
import CatalogError from "@/components/catalog-error";
import { ProductGridSkeleton } from "@/components/product-card";
import { getBrands, getShopCategories, getStorefrontCatalog } from "@/lib/catalog";
import { brandOptions, categoryOptions, toCardData } from "@/lib/catalog-view";
import ProductCatalog from "./product-catalog";

// Filtered views (?q=, ?kategori=, ?brand=) canonicalize to the full catalog
// so search engines don't index every filter combination as its own page.
export const metadata: Metadata = {
  title: "Semua Produk",
  description:
    "Katalog lengkap pakan kucing, unggas, burung, dan ternak di MIR Pakan Ternak Salatiga. Cari produk, filter per kategori atau merek, dan bandingkan harga.",
  alternates: { canonical: "/produk" },
};

function CatalogSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
      <div aria-hidden="true" className="hidden h-96 animate-pulse rounded-2xl bg-sand lg:block" />
      <div>
        <p className="mb-4 text-sm text-muted" role="status">
          Memuat katalog...
        </p>
        <ProductGridSkeleton />
      </div>
    </div>
  );
}

async function Catalog() {
  const [{ products, error }, { categories }, { brands }] = await Promise.all([
    getStorefrontCatalog(),
    getShopCategories(),
    getBrands(),
  ]);
  if (error) return <CatalogError detail={error} retryHref="/produk" />;

  // Filters list what the API reports; if those lists fail, the catalog still
  // works, with facets derived from the products themselves.
  // ProductCatalog reads filters from the URL, so it renders on the client.
  return (
    <Suspense fallback={<CatalogSkeleton />}>
      <ProductCatalog
        brands={brandOptions(brands, products)}
        categories={categoryOptions(categories, products)}
        products={toCardData(products)}
      />
    </Suspense>
  );
}

export default function ProductsPage() {
  return (
    <section className="bg-canvas px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <Breadcrumb items={[{ label: "Beranda", href: "/" }, { label: "Semua produk" }]} />
        <h1 className="mb-6 mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Semua produk
        </h1>
        <Suspense fallback={<CatalogSkeleton />}>
          <Catalog />
        </Suspense>
      </div>
    </section>
  );
}
