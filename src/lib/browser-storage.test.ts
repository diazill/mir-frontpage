import { afterEach, beforeAll, describe, expect, it } from "vitest";

// cart.ts and id-list-store.ts read window.localStorage; tests run in Node, so
// give them a minimal in-memory window.
const storage = new Map<string, string>();
beforeAll(() => {
  Object.assign(globalThis, {
    window: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => void storage.set(key, value),
      },
      addEventListener: () => {},
      removeEventListener: () => {},
    },
  });
});

describe("cart", async () => {
  const cart = await import("./cart");
  afterEach(() => cart.clearCart());

  it("adds up quantities and caps them at MAX_QUANTITY", () => {
    cart.addToCart("7", 2);
    cart.addToCart("7", 3);
    expect(cart.getCartSnapshot()).toEqual({ "7": 5 });
    cart.addToCart("7", 500);
    expect(cart.getCartSnapshot()["7"]).toBe(cart.MAX_QUANTITY);
  });

  it("removes an item when its quantity drops to zero", () => {
    cart.addToCart("7");
    cart.setCartQuantity("7", 0);
    expect(cart.getCartSnapshot()).toEqual({});
  });

  it("keeps only positive whole quantities from a saved cart", () => {
    cart.replaceCart({ a: 2, b: 0, c: -1, d: 1.5 });
    expect(cart.getCartSnapshot()).toEqual({ a: 2 });
  });

  it("persists to localStorage", () => {
    cart.addToCart("9", 4);
    expect(JSON.parse(storage.get("mir-cart-v1") ?? "{}")).toEqual({ "9": 4 });
  });
});

describe("createIdListStore", async () => {
  const { createIdListStore } = await import("./id-list-store");

  it("puts the newest id first, without duplicates, up to the limit", () => {
    const store = createIdListStore("test-list-a", 3);
    for (const id of ["1", "2", "3", "2", "4"]) store.add(id);
    expect(JSON.parse(storage.get("test-list-a") ?? "[]")).toEqual(["4", "2", "3"]);
    expect(store.has("1")).toBe(false);
  });

  it("ignores unsafe ids and corrupt stored data", () => {
    storage.set("test-list-b", "{not json");
    const store = createIdListStore("test-list-b", 10);
    expect(store.has("x")).toBe(false);
    store.add("<script>");
    store.add("ok-1");
    expect(JSON.parse(storage.get("test-list-b") ?? "[]")).toEqual(["ok-1"]);
  });
});
