/** localStorage key for the visitor's choice: "light" or "dark". No key = follow the OS. */
export const THEME_STORAGE_KEY = "mir-theme";

/**
 * Runs in <head> before the page paints, so a dark-mode visitor never sees a
 * flash of the light theme. Kept tiny and dependency-free on purpose.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
