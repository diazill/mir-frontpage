import { describe, expect, it } from "vitest";
import type { StorefrontProduct } from "./catalog";
import { brandOptions, categoryOptions, facetsFrom, toCardData } from "./catalog-view";

const product = (id: string, category: string | null, brand: string | null): StorefrontProduct => ({
  id,
  slug: `produk-${id}`,
  title: `Produk ${id}`,
  blurb: "Deskripsi panjang yang tidak perlu dikirim ke browser.",
  category: category ? { name: category, slug: category.toLowerCase() } : null,
  brand: brand ? { name: brand, slug: brand.toLowerCase(), logoUrl: null } : null,
  weightGram: 1000,
  price: 10000,
  image: null,
  images: [],
  stockStatus: "tersedia",
  updatedAt: null,
});

const products = [
  product("1", "Kucing", "Whiskas"),
  product("2", "Kucing", "Me-O"),
  product("3", "Burung", "Whiskas"),
  product("4", null, null),
];

describe("facetsFrom", () => {
  it("counts products per slug and skips missing values", () => {
    expect(facetsFrom(products.map((item) => item.category))).toEqual([
      { value: "kucing", label: "Kucing", count: 2 },
      { value: "burung", label: "Burung", count: 1 },
    ]);
  });
});

describe("categoryOptions", () => {
  it("prefers the API list and falls back to the products", () => {
    const api = [{ id: "9", name: "Unggas", slug: "unggas", parentId: null, productCount: 7, sortOrder: 1 }];
    expect(categoryOptions(api, products)).toEqual([{ value: "unggas", label: "Unggas", count: 7 }]);
    expect(categoryOptions([], products).map((option) => option.value)).toEqual(["kucing", "burung"]);
  });
});

describe("brandOptions", () => {
  const api = [
    { id: "1", name: "Whiskas", slug: "whiskas", logoUrl: null, productCount: 30 },
    { id: "2", name: "Bolt", slug: "bolt", logoUrl: null, productCount: 0 },
  ];

  it("hides empty brands and sorts by name", () => {
    expect(brandOptions(api, products)).toEqual([{ value: "whiskas", label: "Whiskas", count: 30 }]);
    expect(brandOptions([], products).map((option) => option.label)).toEqual(["Me-O", "Whiskas"]);
  });

  it("counts only the given products for a category page", () => {
    const cats = products.filter((item) => item.category?.slug === "kucing");
    expect(brandOptions(api, cats, { fromProducts: true })).toEqual([
      { value: "me-o", label: "Me-O", count: 1 },
      { value: "whiskas", label: "Whiskas", count: 1 },
    ]);
  });
});

describe("toCardData", () => {
  it("drops fields the cards do not use", () => {
    const [card] = toCardData([products[0]]);
    expect(card).not.toHaveProperty("blurb");
    expect(card).not.toHaveProperty("images");
    expect(card).toMatchObject({ id: "1", slug: "produk-1", price: 10000 });
  });
});
