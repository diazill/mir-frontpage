import { useSyncExternalStore } from "react";

// Favorite products (wishlist): product ids, newest first, kept in
// localStorage. The account API has no wishlist yet; once it does, this list
// syncs to the account the same way the cart does.

const STORAGE_KEY = "mir-favorit-v1";
const MAX_FAVORITES = 100;
const ID_PATTERN = /^[\w-]{1,64}$/;

type Favorites = readonly string[];

const EMPTY: Favorites = Object.freeze([]);

let cache: Favorites | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): Favorites {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return EMPTY;
    const ids = value.filter((id): id is string => typeof id === "string" && ID_PATTERN.test(id));
    return [...new Set(ids)].slice(0, MAX_FAVORITES);
  } catch {
    return EMPTY;
  }
}

function read(): Favorites {
  if (cache === null) {
    try {
      cache = parse(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

function write(next: Favorites) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // The in-memory list still updates for this visit.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function addFavorite(productId: string) {
  const current = read();
  if (current.includes(productId)) return;
  write([productId, ...current].slice(0, MAX_FAVORITES));
}

export function removeFavorite(productId: string) {
  write(read().filter((id) => id !== productId));
}

/** Adds or removes; returns true when the product is now a favorite. */
export function toggleFavorite(productId: string) {
  if (read().includes(productId)) {
    removeFavorite(productId);
    return false;
  }
  addFavorite(productId);
  return true;
}

/** Product ids, newest first. Empty during server render and hydration. */
export function useFavorites(): Favorites {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function useIsFavorite(productId: string) {
  return useFavorites().includes(productId);
}
