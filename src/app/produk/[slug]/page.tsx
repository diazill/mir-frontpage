import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import Breadcrumb from "@/components/breadcrumb";
import CatalogError from "@/components/catalog-error";
import FavoriteButton from "@/components/favorite-button";
import { ArrowRightIcon } from "@/components/icons";
import ProductCard, { ProductGrid } from "@/components/product-card";
import RecentlyViewed, { RecordProductView } from "@/components/recently-viewed";
import { formatPrice, formatWeight } from "@/lib/format";
import ProductGallery from "./product-gallery";
import ProductInquiry from "./product-inquiry";
import ProductShare from "./product-share";
import { getProduct, getStorefrontCatalog, type StorefrontProduct } from "@/lib/catalog";
import JsonLd from "@/lib/json-ld";
import { inStockFirst } from "@/lib/search";
import { getStoreInfo } from "@/lib/store";
import {
  absoluteUrl,
  BASE_OPEN_GRAPH,
  DEFAULT_OG_IMAGE,
  SITE_NAME,
} from "@/lib/site";

// The whole route must be static, so a product id missing from
// generateStaticParams waits for its full render instead of being served the
// streamed fallback shell. notFound() therefore runs before the response
// starts and unknown products get a real 404 status, not a soft 404.
export const ensureStatic = "navigation";

// Awaiting params outside <Suspense> is intentional (it is what makes the 404
// above possible), so opt this route out of Instant Navigation insights.
// This does not relax the ensureStatic validation.
export const instant = false;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

// Cache Components requires at least one param. Known products are prerendered
// at build time; other keys (old slugs, numeric ids from shared links) render
// on first request and redirect. The placeholder keeps the build working when
// the API is unreachable and resolves to notFound() below.
/**
 * Looks the product up in the cached catalog list first, so prerendering every
 * product costs one list request instead of one request per product. Only keys
 * the list does not know (numeric ids, old slugs, missing products) go to
 * `GET /products/{key}`, which also resolves them for the redirect.
 */
async function findProduct(key: string) {
  const catalog = await getStorefrontCatalog();
  const product = catalog.products.find((item) => item.slug === key);
  return product ? { product, error: null } : getProduct(key);
}

export async function generateStaticParams() {
  const { products } = await getStorefrontCatalog();
  return products.length > 0
    ? products.map((product) => ({ slug: product.slug }))
    : [{ slug: "__placeholder__" }];
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { product } = await findProduct(slug);

  if (!product) {
    return { title: "Produk tidak ditemukan" };
  }

  const description =
    product.blurb?.trim() ||
    `${product.title}${product.brand ? ` dari ${product.brand.name}` : ""}. Lihat harga dan ketersediaan produk di ${SITE_NAME}.`;
  const path = `/produk/${product.slug}`;

  return {
    title: product.title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...BASE_OPEN_GRAPH,
      title: `${product.title} | ${SITE_NAME}`,
      description,
      url: path,
      images: [product.image ? { url: product.image, alt: product.title } : DEFAULT_OG_IMAGE],
    },
  };
}

function productJsonLd(product: StorefrontProduct) {
  const url = absoluteUrl(`/produk/${product.slug}`);
  const images = product.images.length
    ? product.images.map((image) => absoluteUrl(image.url))
    : product.image
      ? [absoluteUrl(product.image)]
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": url,
    name: product.title,
    sku: product.id,
    url,
    image: images,
    description: product.blurb?.trim() || undefined,
    category: product.category?.name,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    weight: {
      "@type": "QuantitativeValue",
      value: product.weightGram,
      unitCode: "GRM",
    },
    offers: {
      "@type": "Offer",
      url,
      price: product.price,
      priceCurrency: "IDR",
      availability:
        product.stockStatus === "tersedia"
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: SITE_NAME },
    },
  };
}

/**
 * Up to five other products from the same animal category: same brand first,
 * then whatever is in stock. Falls back to the same brand when the category
 * has nothing else.
 */
function relatedProducts(product: StorefrontProduct, catalog: StorefrontProduct[]) {
  const others = catalog.filter((item) => item.id !== product.id);
  const sameCategory = product.category
    ? others.filter((item) => item.category?.slug === product.category?.slug)
    : [];
  const pool = sameCategory.length > 0
    ? sameCategory
    : others.filter((item) => product.brand && item.brand?.slug === product.brand.slug);
  const sameBrand = (item: StorefrontProduct) => Boolean(product.brand && item.brand?.slug === product.brand.slug);
  const ranked = pool.toSorted((a, b) => Number(sameBrand(b)) - Number(sameBrand(a)));
  return inStockFirst(ranked).slice(0, 5);
}

function RelatedProducts({ product, related }: { product: StorefrontProduct; related: StorefrontProduct[] }) {
  if (related.length === 0) return null;
  const moreHref = product.category
    ? `/produk?kategori=${encodeURIComponent(product.category.slug)}`
    : "/produk";
  return (
    <section aria-labelledby="produk-serupa">
      <div className="mb-5 flex items-end justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight text-ink" id="produk-serupa">
          Produk serupa
        </h2>
        <Link
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand-fg hover:text-brand-fg-strong"
          href={moreHref}
        >
          {product.category ? `Semua produk ${product.category.name.toLowerCase()}` : "Semua produk"}
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
      <ProductGrid>
        {related.map((item) => (
          <ProductCard key={item.id} product={item} />
        ))}
      </ProductGrid>
    </section>
  );
}

function ProductDetail({ product, whatsapp }: { product: StorefrontProduct; whatsapp: string }) {
  const inStock = product.stockStatus === "tersedia";

  return (
    <section className="bg-canvas px-4 py-8 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-7xl">
        <Breadcrumb
          items={[
            { label: "Beranda", href: "/" },
            { label: "Produk", href: "/produk" },
            ...(product.category
              ? [{ label: product.category.name, href: `/produk?kategori=${encodeURIComponent(product.category.slug)}` }]
              : []),
            { label: product.title },
          ]}
        />

        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
          <ProductGallery images={product.images} title={product.title} />

          <div className="lg:sticky lg:top-40">
            {/* In stock is the normal case and needs no label; only sold-out
                and the store's pick are called out. */}
            <div className="flex flex-wrap items-center gap-2 empty:hidden">
              {!inStock && (
                <span className="inline-flex items-center gap-2 rounded-full bg-danger-tint px-3 py-1.5 text-xs font-bold text-danger">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-danger-dot" />
                  Stok habis
                </span>
              )}
              {product.badge && (
                <span className="rounded-full bg-brand-tint px-3 py-1.5 text-xs font-semibold text-sage">
                  {product.badge}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-start justify-between gap-4">
              <h1 className="text-2xl font-semibold leading-tight tracking-tight text-ink [text-wrap:balance] sm:text-3xl lg:text-4xl">
                {product.title}
              </h1>
              <FavoriteButton productId={product.id} title={product.title} />
            </div>
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
              {product.brand && (
                <Link
                  className="font-semibold text-sage hover:text-brand-fg"
                  href={`/produk?brand=${encodeURIComponent(product.brand.slug)}`}
                >
                  {product.brand.name}
                </Link>
              )}
              {product.brand && <span aria-hidden="true">·</span>}
              {product.category && (
                <>
                  <span>{product.category.name}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{formatWeight(product.weightGram)}</span>
            </p>

            <p className="mt-6 text-3xl font-bold tabular-nums tracking-tight text-brand-fg">
              {formatPrice(product.price)}
            </p>

            <ProductInquiry
              price={product.price}
              productId={product.id}
              stockStatus={product.stockStatus}
              title={product.title}
              whatsapp={whatsapp}
            />
            <ProductShare title={product.title} url={absoluteUrl(`/produk/${product.slug}`)} />

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="text-lg font-semibold text-ink">Tentang produk</h2>
              <p className="mt-3 max-w-prose whitespace-pre-line text-sm leading-7 text-body">
                {product.blurb?.trim() ||
                  "Deskripsi produk ini belum tersedia. Tanyakan detailnya ke tim MIR lewat WhatsApp."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// No <Suspense> above the lookup (see `ensureStatic` above).
export default async function ProductDetailPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const [{ product, error }, store, catalog] = await Promise.all([
    findProduct(slug),
    getStoreInfo(),
    getStorefrontCatalog(),
  ]);

  if (error) {
    return (
      <section className="bg-canvas px-4 py-12 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <CatalogError detail={error} retryHref={`/produk/${encodeURIComponent(slug)}`} />
        </div>
      </section>
    );
  }

  if (!product) notFound();

  // Old links (/produk/8 or a renamed slug) move to the current slug for good.
  if (product.slug !== slug) permanentRedirect(`/produk/${product.slug}`);

  return (
    <>
      <JsonLd data={productJsonLd(product)} />
      <ProductDetail product={product} whatsapp={store.whatsapp} />
      <RecordProductView productId={product.id} />
      <div className="bg-canvas px-4 pb-14 sm:px-8 sm:pb-20">
        <div className="mx-auto max-w-7xl space-y-14 border-t border-line pt-12">
          <RelatedProducts product={product} related={relatedProducts(product, catalog.products)} />
          <RecentlyViewed excludeId={product.id} />
        </div>
      </div>
    </>
  );
}
