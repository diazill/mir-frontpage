import { describe, expect, it } from "vitest";
import { toStorefrontProduct } from "./catalog";

const apiProduct = {
  id: 33,
  slug: "whiskas-tuna-1-2kg",
  title: "Whiskas Tuna 1,2 kg",
  blurb: "Makanan kucing dewasa.",
  price: 65000,
  weight_gram: 1200,
  stock_status: "tersedia",
  is_best_product: true,
  category: { name: "Kucing", slug: "kucing" },
  brand: { name: "Whiskas", slug: "whiskas", logo_url: null },
  image: null,
  images: [
    { id: 2, url: "https://x.supabase.co/b.webp", is_primary: false, sort_order: 2 },
    { id: 1, url: "https://x.supabase.co/a.webp", is_primary: true, sort_order: 1 },
  ],
  updated_at: "2026-12-01T10:00:00Z",
};

describe("toStorefrontProduct", () => {
  it("maps the API fields", () => {
    expect(toStorefrontProduct(apiProduct)).toMatchObject({
      id: "33",
      slug: "whiskas-tuna-1-2kg",
      price: 65000,
      weightGram: 1200,
      stockStatus: "tersedia",
      badge: "Pilihan MIR",
      category: { name: "Kucing", slug: "kucing" },
      brand: { name: "Whiskas", slug: "whiskas", logoUrl: null },
      updatedAt: "2026-12-01T10:00:00Z",
    });
  });

  it("orders photos as set in the dashboard and uses the primary one as the cover", () => {
    const product = toStorefrontProduct(apiProduct);
    expect(product?.images.map((image) => image.id)).toEqual(["1", "2"]);
    expect(product?.image).toBe("https://x.supabase.co/a.webp");
  });

  it("falls back to the id when the slug is missing, and slugifies names", () => {
    const product = toStorefrontProduct({ ...apiProduct, slug: "", category: { name: "Pakan Burung" }, brand: null });
    expect(product?.slug).toBe("33");
    expect(product?.category).toEqual({ name: "Pakan Burung", slug: "pakan-burung" });
    expect(product?.brand).toBeNull();
  });

  it("rejects records missing required fields or with an unknown stock status", () => {
    expect(toStorefrontProduct(null)).toBeNull();
    expect(toStorefrontProduct({ ...apiProduct, price: "65000" })).toBeNull();
    expect(toStorefrontProduct({ ...apiProduct, stock_status: "preorder" })).toBeNull();
    const withoutWeight: Record<string, unknown> = { ...apiProduct };
    delete withoutWeight.weight_gram;
    expect(toStorefrontProduct(withoutWeight)).toBeNull();
  });

  it("has no badge or photos when the API has none", () => {
    const product = toStorefrontProduct({ ...apiProduct, is_best_product: false, images: [], image: null });
    expect(product?.badge).toBeUndefined();
    expect(product?.image).toBeNull();
    expect(product?.images).toEqual([]);
  });
});
