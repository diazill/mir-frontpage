"use client";

import { useEffect } from "react";
import { THEME_STORAGE_KEY } from "@/lib/theme";
import { MoonIcon, SunIcon } from "./icons";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
}

/**
 * Light/dark switch. Which icon shows is pure CSS (`dark:`), so the server
 * HTML and the first client render are identical and nothing flickers.
 */
export default function ThemeToggle() {
  // Until the visitor picks a theme, follow the OS setting as it changes.
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    function onChange(event: MediaQueryListEvent) {
      try {
        if (window.localStorage.getItem(THEME_STORAGE_KEY)) return;
      } catch {
        // Storage blocked: still follow the OS.
      }
      applyTheme(event.matches);
    }
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  function toggle() {
    const dark = !document.documentElement.classList.contains("dark");
    applyTheme(dark);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, dark ? "dark" : "light");
    } catch {
      // The switch still works for this visit.
    }
  }

  return (
    <button
      aria-label="Ganti tema terang atau gelap"
      className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-brand-tint hover:text-brand-fg"
      onClick={toggle}
      title="Ganti tema"
      type="button"
    >
      <MoonIcon className="h-5 w-5 dark:hidden" />
      <SunIcon className="hidden h-5 w-5 dark:block" />
    </button>
  );
}
