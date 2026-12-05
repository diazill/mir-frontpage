import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/keranjang", "/akun", "/masuk", "/daftar", "/lupa-sandi", "/favorit"] },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
