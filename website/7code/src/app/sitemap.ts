import type { MetadataRoute } from "next";
import { publishedProjects } from "@/lib/data";
import { siteUrl } from "@/lib/mail";

export const dynamic = "force-dynamic";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/portfolio`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/zamow`, priority: 0.8 },
    { url: `${base}/prywatnosc`, priority: 0.2 },
    ...publishedProjects().map((p) => ({ url: `${base}/portfolio/${p.slug}`, lastModified: new Date(p.updated_at), priority: 0.6 })),
  ];
}
