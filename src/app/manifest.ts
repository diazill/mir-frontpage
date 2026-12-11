import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/site";

// Lets shoppers add the store to their phone's home screen and open it like an
// app (no browser bar). There is no service worker: the catalog needs live
// prices and stock, so an offline copy would only show stale data.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: "MIR",
    description: SITE_DESCRIPTION,
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    // --color-canvas and --color-brand in globals.css.
    background_color: "#fbfaf6",
    theme_color: "#1e513c",
    categories: ["shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Semua produk", url: "/produk" },
      { name: "Keranjang", url: "/keranjang" },
      { name: "Favorit", url: "/favorit" },
    ],
  };
}
