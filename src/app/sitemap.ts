import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

const siteUrl = getSiteUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/welcome`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/stories`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/scripture`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/companion`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
