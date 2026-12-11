import type { MetadataRoute } from "next";
import { getShopCategories, getStorefrontCatalog } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ products }, { categories }] = await Promise.all([getStorefrontCatalog(), getShopCategories()]);

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/produk"), changeFrequency: "daily", priority: 0.9 },
    { url: absoluteUrl("/brand"), changeFrequency: "weekly", priority: 0.6 },
    { url: absoluteUrl("/lokasi"), changeFrequency: "monthly", priority: 0.6 },
    { url: absoluteUrl("/tentang"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/kontak"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/kebijakan-privasi"), changeFrequency: "yearly", priority: 0.2 },
    { url: absoluteUrl("/syarat-ketentuan"), changeFrequency: "yearly", priority: 0.2 },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories.map((category) => ({
    url: absoluteUrl(`/kategori/${category.slug}`),
    changeFrequency: "daily",
    priority: 0.85,
  }));

  // If the API is down, the sitemap still lists the static pages.
  const productPages: MetadataRoute.Sitemap = products.map((product) => ({
    url: absoluteUrl(`/produk/${product.slug}`),
    lastModified: product.updatedAt ?? undefined,
    changeFrequency: "weekly",
    priority: 0.8,
    images: product.image ? [absoluteUrl(product.image)] : undefined,
  }));

  return [...staticPages, ...categoryPages, ...productPages];
}
