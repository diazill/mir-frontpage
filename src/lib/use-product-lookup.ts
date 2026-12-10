import { useEffect, useState } from "react";
import type { CartProduct } from "@/app/api/cart-products/route";
import type { ProductCardData } from "@/components/product-card";

type Lookup = { key: string; products: CartProduct[]; failed: boolean };

/**
 * Current price and stock for product ids stored in the browser (favorites,
 * recently viewed). Data always comes from Laravel via /api/cart-products.
 * Returns the products in the order of `ids`; unknown ids are skipped.
 */
export function useProductLookup(ids: readonly string[]) {
  const key = ids.join(",");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [attempt, setAttempt] = useState(0);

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
  }, [key, attempt]);

  // The list may hold ids or slugs; index by both.
  const byKey = new Map(
    (lookup?.products ?? []).flatMap((product) => [[product.id, product], [product.slug, product]] as const),
  );
  const items = ids.flatMap((id) => {
    const product = byKey.get(id);
    return product ? [{ id, product }] : [];
  });

  return {
    items,
    /** True until the first answer arrives; later refetches keep the old list on screen. */
    loading: Boolean(key) && !lookup,
    failed: Boolean(lookup?.failed && lookup.key === key),
    retry: () => setAttempt((count) => count + 1),
  };
}

export function toProductCard(product: CartProduct): ProductCardData {
  return {
    id: product.id,
    slug: product.slug,
    title: product.title,
    brand: product.brand ? { name: product.brand, slug: "", logoUrl: null } : null,
    category: null,
    weightGram: product.weightGram,
    price: product.price,
    image: product.image,
    stockStatus: product.stockStatus,
    badge: undefined,
  };
}
