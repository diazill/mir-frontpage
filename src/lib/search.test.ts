import { describe, expect, it } from "vitest";
import { inStockFirst, matchesQuery, normalizeQuery } from "./search";

const product = (title: string, extra: Partial<{ category: string; brand: string }> = {}) => ({
  title,
  category: extra.category ? { name: extra.category } : null,
  brand: extra.brand ? { name: extra.brand } : null,
});

describe("matchesQuery", () => {
  it("matches title, category and brand, ignoring case", () => {
    const item = product("Whiskas Tuna 1,2 kg", { category: "Kucing", brand: "Whiskas" });
    expect(matchesQuery(item, normalizeQuery("  TUNA "))).toBe(true);
    expect(matchesQuery(item, normalizeQuery("kucing"))).toBe(true);
    expect(matchesQuery(item, normalizeQuery("burung"))).toBe(false);
  });

  it("matches everything for an empty query", () => {
    expect(matchesQuery(product("Milet"), "")).toBe(true);
  });

  it("does not crash without category or brand", () => {
    expect(matchesQuery(product("Bekatul"), "bekatul")).toBe(true);
  });
});

describe("inStockFirst", () => {
  it("moves sold-out items last and keeps the order within each group", () => {
    const items = [
      { id: "a", stockStatus: "habis" as const },
      { id: "b", stockStatus: "tersedia" as const },
      { id: "c", stockStatus: "habis" as const },
      { id: "d", stockStatus: "tersedia" as const },
    ];
    expect(inStockFirst(items).map((item) => item.id)).toEqual(["b", "d", "a", "c"]);
    // The input is not mutated.
    expect(items[0].id).toBe("a");
  });
});
