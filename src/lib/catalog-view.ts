// Shapes catalog data for the client catalog (ProductCatalog), shared by
// /produk and /kategori/[slug].

import type { ProductCardData } from "@/components/product-card";
import type { StorefrontBrand, StorefrontCategory, StorefrontProduct } from "./catalog";

/** `value` is the slug used in the URL; `label` is what shoppers read. */
export type FacetOption = { value: string; label: string; count: number };

/** Facets counted from the products themselves (used when an API list fails). */
export function facetsFrom(values: ({ slug: string; name: string } | null)[]): FacetOption[] {
  const facets = new Map<string, FacetOption>();
  for (const value of values) {
    if (!value) continue;
    const facet = facets.get(value.slug) ?? { value: value.slug, label: value.name, count: 0 };
    facet.count += 1;
    facets.set(value.slug, facet);
  }
  return [...facets.values()];
}

/** Category filter options: the API's list, else derived from `products`. */
export function categoryOptions(categories: StorefrontCategory[], products: StorefrontProduct[]): FacetOption[] {
  return categories.length
    ? categories.map(({ slug, name, productCount }) => ({ value: slug, label: name, count: productCount }))
    : facetsFrom(products.map((product) => product.category));
}

/**
 * Brand filter options sorted by name. From the API's list when it has one,
 * unless `fromProducts` asks to count only the given products (category pages,
 * where a brand's total across the catalog would be misleading).
 */
export function brandOptions(
  brands: StorefrontBrand[],
  products: StorefrontProduct[],
  { fromProducts = false } = {},
): FacetOption[] {
  const options =
    brands.length && !fromProducts
      ? brands
          .filter((brand) => brand.productCount > 0)
          .map(({ slug, name, productCount }) => ({ value: slug, label: name, count: productCount }))
      : facetsFrom(products.map((product) => product.brand));
  return options.toSorted((a, b) => a.label.localeCompare(b.label, "id-ID"));
}

/** Only what the cards and filters need goes to the browser. */
export function toCardData(products: StorefrontProduct[]): ProductCardData[] {
  return products.map(({ id, slug, title, brand, category, weightGram, price, image, stockStatus, badge }) => ({
    id,
    slug,
    title,
    brand,
    category,
    weightGram,
    price,
    image,
    stockStatus,
    badge,
  }));
}
