import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Breadcrumb from "@/components/breadcrumb";
import CatalogError from "@/components/catalog-error";
import ProductCard, { ProductGrid } from "@/components/product-card";
import { getBrands, getShopCategories, getStorefrontCatalog, type StorefrontProduct } from "@/lib/catalog";
import { brandOptions, categoryOptions, toCardData } from "@/lib/catalog-view";
import JsonLd from "@/lib/json-ld";
import { inStockFirst } from "@/lib/search";
import { absoluteUrl, BASE_OPEN_GRAPH, DEFAULT_OG_IMAGE, SITE_NAME } from "@/lib/site";
import ProductCatalog from "../../produk/product-catalog";

// One indexable page per animal, e.g. /kategori/kucing. /produk?kategori=…
// still works as a filter, but canonicalizes to /produk.
//
// Like /produk/[slug]: fully static, so an unknown slug gets a real 404 status
// instead of a streamed soft 404.
export const ensureStatic = "navigation";
export const instant = false;

type CategoryPageProps = { params: Promise<{ slug: string }> };

/** Matches what ProductCatalog shows first: four rows of the widest grid. */
const FIRST_BATCH = 20;

/**
 * The category and its products. The category comes from the categories API,
 * or from the products themselves when that list is unavailable.
 */
async function loadCategory(slug: string) {
  const [catalog, { categories }, { brands }] = await Promise.all([
    getStorefrontCatalog(),
    getShopCategories(),
    getBrands(),
  ]);
  const products = catalog.products.filter((product) => product.category?.slug === slug);
  const category =
    categories.find((item) => item.slug === slug) ??
    (products[0]?.category ? { name: products[0].category.name, slug } : null);
  return { catalog, categories, brands, category, products };
}

export async function generateStaticParams() {
  const { categories } = await getShopCategories();
  return categories.length > 0 ? categories.map(({ slug }) => ({ slug })) : [{ slug: "__placeholder__" }];
}

/** Brand names in this category, most products first. */
function topBrands(products: StorefrontProduct[]) {
  return brandOptions([], products)
    .toSorted((a, b) => b.count - a.count)
    .map((option) => option.label);
}

function describe(name: string, count: number, brandNames: string[]) {
  const brands = brandNames.length
    ? ` dari ${brandNames.slice(0, 3).join(", ")}${brandNames.length > 3 ? ", dan merek lain" : ""}`
    : "";
  return `${count} produk untuk ${name.toLocaleLowerCase("id-ID")}${brands} di ${SITE_NAME} Salatiga. Cek harga dan stok, lalu pesan lewat WhatsApp atau ambil di toko.`;
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { category, products, catalog } = await loadCategory(slug);
  if (!category) return { title: catalog.error ? "Katalog tidak tersedia" : "Kategori tidak ditemukan" };

  const description = describe(category.name, products.length, topBrands(products));
  const path = `/kategori/${category.slug}`;
  const image = products.find((product) => product.image)?.image;

  return {
    title: `Produk ${category.name}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...BASE_OPEN_GRAPH,
      title: `Produk ${category.name} | ${SITE_NAME}`,
      description,
      url: path,
      images: [image ? { url: image, alt: `Produk ${category.name}` } : DEFAULT_OG_IMAGE],
    },
  };
}

function itemListJsonLd(name: string, path: string, slugs: string[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Produk ${name}`,
    url: absoluteUrl(path),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: slugs.length,
      itemListElement: slugs.map((slug, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/produk/${slug}`),
      })),
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const { catalog, categories, brands, category, products } = await loadCategory(slug);

  if (!category) {
    if (catalog.error) {
      return (
        <section className="bg-canvas px-4 py-12 sm:px-8">
          <div className="mx-auto max-w-3xl">
            <CatalogError detail={catalog.error} retryHref={`/kategori/${encodeURIComponent(slug)}`} />
          </div>
        </section>
      );
    }
    notFound();
  }

  const cards = toCardData(products);
  const brandFacets = brandOptions(brands, products, { fromProducts: true });
  const path = `/kategori/${category.slug}`;
  // Server-rendered list for search engines and the first paint; the
  // interactive catalog (which reads ?q=, ?brand= … on the client) replaces it.
  const firstBatch = inStockFirst(cards).slice(0, FIRST_BATCH);

  return (
    <section className="bg-canvas px-4 py-8 sm:px-8 sm:py-12">
      <JsonLd data={itemListJsonLd(category.name, path, inStockFirst(cards).map((card) => card.slug))} />
      <div className="mx-auto max-w-7xl">
        <Breadcrumb
          items={[{ label: "Beranda", href: "/" }, { label: "Produk", href: "/produk" }, { label: category.name }]}
        />
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">Produk {category.name}</h1>
        <p className="mb-6 mt-2 max-w-2xl text-base leading-7 text-body">
          {describe(category.name, products.length, topBrands(products))}
        </p>
        <Suspense
          fallback={
            // Same columns as ProductCatalog, so nothing jumps when it takes over.
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-8">
              <div aria-hidden="true" className="hidden h-96 animate-pulse rounded-2xl bg-sand lg:block" />
              <div className="min-w-0 pt-15">
                <h2 className="sr-only">Daftar produk</h2>
                <ProductGrid>
                  {firstBatch.map((product, index) => (
                    <ProductCard eager={index < 4} key={product.id} product={product} />
                  ))}
                </ProductGrid>
              </div>
            </div>
          }
        >
          <ProductCatalog
            brands={brandFacets}
            categories={categoryOptions(categories, catalog.products)}
            lockedCategory={category.slug}
            products={cards}
          />
        </Suspense>
      </div>
    </section>
  );
}
