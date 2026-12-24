import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number) => ({
    url: siteUrl.replace(/\/$/, "") + path, lastModified: new Date(), changeFrequency: "monthly" as const, priority,
  });
  return [page("/", 1), page("/psyclick", 0.8), page("/cv", 0.6), page("/works", 0.7)];
}
