import type { MetadataRoute } from "next";
import { properties } from "@/data/properties";
import { site } from "@/data/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: site.url, priority: 1 }, ...properties.map((p) => ({ url: `${site.url}/properties/${p.slug}`, priority: 0.7 }))];
}
