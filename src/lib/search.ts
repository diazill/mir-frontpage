// Client-safe product matching, shared by the catalog filter and /api/search.

type Searchable = {
  title: string;
  category: { name: string } | null;
  brand: { name: string } | null;
};

/**
 * Puts products in stock before sold-out ones. The sort is stable, so any
 * order applied before (price, dashboard order) is kept within each group.
 */
export function inStockFirst<T extends { stockStatus: "tersedia" | "habis" }>(items: T[]): T[] {
  return items.toSorted(
    (a, b) => Number(a.stockStatus !== "tersedia") - Number(b.stockStatus !== "tersedia"),
  );
}

export function normalizeQuery(query: string) {
  return query.trim().toLocaleLowerCase("id-ID");
}

/** `query` must already be normalized. An empty query matches everything. */
export function matchesQuery(product: Searchable, query: string) {
  if (!query) return true;
  return `${product.title} ${product.category?.name ?? ""} ${product.brand?.name ?? ""}`
    .toLocaleLowerCase("id-ID")
    .includes(query);
}
