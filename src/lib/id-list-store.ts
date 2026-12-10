import { useSyncExternalStore } from "react";

// A list of product ids (newest first) kept in localStorage and shared across
// tabs. Used for favorites and recently viewed products.

const ID_PATTERN = /^[\w-]{1,64}$/;
const EMPTY: readonly string[] = Object.freeze([]);
const noopSubscribe = () => () => {};

export function createIdListStore(storageKey: string, maxItems: number) {
  let cache: readonly string[] | null = null;
  const listeners = new Set<() => void>();

  function parse(raw: string | null): readonly string[] {
    if (!raw) return EMPTY;
    try {
      const value: unknown = JSON.parse(raw);
      if (!Array.isArray(value)) return EMPTY;
      const ids = value.filter((id): id is string => typeof id === "string" && ID_PATTERN.test(id));
      return [...new Set(ids)].slice(0, maxItems);
    } catch {
      return EMPTY;
    }
  }

  function read() {
    if (cache === null) {
      try {
        cache = parse(window.localStorage.getItem(storageKey));
      } catch {
        // Storage can be blocked (private mode, disabled site data).
        cache = EMPTY;
      }
    }
    return cache;
  }

  function write(next: readonly string[]) {
    cache = next;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // The in-memory list still updates for this visit.
    }
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) {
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

  return {
    has: (id: string) => read().includes(id),
    /** Puts `id` first (moving it if it was already in the list). */
    add: (id: string) => {
      if (!ID_PATTERN.test(id)) return;
      write([id, ...read().filter((item) => item !== id)].slice(0, maxItems));
    },
    remove: (id: string) => write(read().filter((item) => item !== id)),
    /** Ids, newest first. Empty during server render and hydration. */
    useIds: () => useSyncExternalStore(subscribe, read, () => EMPTY),
  };
}

/** False during server render and hydration, true once localStorage can be read. */
export function useClientReady() {
  return useSyncExternalStore(noopSubscribe, () => true, () => false);
}
