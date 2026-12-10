"use client";

import { useEffect } from "react";
import { useClientReady } from "@/lib/id-list-store";
import { recordProductView, useRecentlyViewed } from "@/lib/recently-viewed";
import { toProductCard, useProductLookup } from "@/lib/use-product-lookup";
import ProductCard, { ProductGrid } from "./product-card";

/** Remembers that this product page was opened (in this browser only). */
export function RecordProductView({ productId }: { productId: string }) {
  useEffect(() => {
    recordProductView(productId);
  }, [productId]);
  return null;
}

/**
 * "Terakhir dilihat" row. Renders nothing until there is something to show,
 * so first-time visitors never see an empty section.
 */
export default function RecentlyViewed({
  excludeId,
  limit = 5,
  className = "",
}: {
  excludeId?: string;
  limit?: number;
  className?: string;
}) {
  const ready = useClientReady();
  const ids = useRecentlyViewed()
    .filter((id) => id !== excludeId)
    .slice(0, limit);
  const { items } = useProductLookup(ids);

  if (!ready || items.length === 0) return null;

  return (
    <section aria-labelledby="terakhir-dilihat" className={className}>
      <h2 className="mb-5 text-2xl font-semibold tracking-tight text-ink" id="terakhir-dilihat">
        Terakhir dilihat
      </h2>
      <ProductGrid>
        {items.map(({ id, product }) => (
          <ProductCard key={id} product={toProductCard(product)} />
        ))}
      </ProductGrid>
    </section>
  );
}
