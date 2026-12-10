import { createIdListStore } from "./id-list-store";

// Favorite products (wishlist), newest first, kept in the browser. The account
// API has no wishlist yet; once it does, this list syncs like the cart.
const store = createIdListStore("mir-favorit-v1", 100);

export const addFavorite = store.add;
export const removeFavorite = store.remove;
export const useFavorites = store.useIds;

/** Adds or removes; returns true when the product is now a favorite. */
export function toggleFavorite(productId: string) {
  if (store.has(productId)) {
    store.remove(productId);
    return false;
  }
  store.add(productId);
  return true;
}

export function useIsFavorite(productId: string) {
  return useFavorites().includes(productId);
}
