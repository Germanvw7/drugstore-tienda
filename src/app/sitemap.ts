import type { MetadataRoute } from "next";
import { listActiveProducts } from "@/lib/products";
import { siteUrl } from "@/lib/site-url";

// Los productos salen de la base, no del momento en que se publicó.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => new URL(path, siteUrl()).href;
  return [
    ...["/", "/productos", "/ofertas", "/locales", "/ayuda"].map((path) => ({
      url: url(path),
    })),
    ...(await listActiveProducts()).map((p) => ({
      url: url(`/productos/${p.slug}`),
      lastModified: p.updatedAt,
    })),
  ];
}
