import type { MetadataRoute } from "next";
import { BIBLE_BOOKS } from "@/content/bible/books";
import { LIBRARY_CATALOG } from "@/content/stories/catalog";
import { getSiteUrl } from "@/lib/site";

const siteUrl = getSiteUrl();

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl}/welcome`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/bible`, changeFrequency: "weekly", priority: 0.9 },
    ...BIBLE_BOOKS.map((book) => ({
      url: `${siteUrl}/bible/${book.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    { url: `${siteUrl}/stories`, changeFrequency: "weekly", priority: 0.8 },
    ...LIBRARY_CATALOG.map((story) => ({
      url: `${siteUrl}/stories/${story.slug}`,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
    { url: `${siteUrl}/scripture`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${siteUrl}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/companion`, changeFrequency: "monthly", priority: 0.6 },
  ];
}
