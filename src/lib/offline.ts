import { BIBLE_BOOKS } from "@/content/bible/books";
import { STORIES } from "@/content/stories";

// Kept across app updates; the service worker never trims this cache.
export const OFFLINE_CACHE = "kids-bible-offline";

export const PACKS = {
  app: {
    label: "App and all stories",
    urls: () => ["/", "/home", "/stories", "/bible", "/companion", "/scripture", "/welcome", "/offline", "/models/manifest.json", ...STORIES.map((story) => `/stories/${story.slug}`)],
  },
  bible: {
    label: "The whole Bible",
    urls: () => ["/bible-data/manifest.json", ...BIBLE_BOOKS.flatMap((book) => [`/bible-data/${book.slug}.json`, `/bible/${book.slug}`])],
  },
} as const;

export type PackId = keyof typeof PACKS;

/** Script and style files referenced by a page, needed to run it offline. */
export function assetPaths(html: string): string[] {
  return [...new Set(html.match(/\/_next\/static\/[^"'\\\s)]+\.(?:js|css|woff2)/gu) ?? [])];
}

export async function savePack(id: PackId, onProgress: (fraction: number) => void): Promise<void> {
  const cache = await caches.open(OFFLINE_CACHE);
  const queue: string[] = [...PACKS[id].urls()];
  const seen = new Set(queue);
  for (let index = 0; index < queue.length; index += 1) {
    const url = queue[index];
    const response = await fetch(url, { cache: "reload" });
    if (!response.ok) throw new Error(`Could not save ${url}`);
    if (response.headers.get("content-type")?.includes("text/html")) {
      for (const asset of assetPaths(await response.clone().text())) {
        if (!seen.has(asset)) {
          seen.add(asset);
          queue.push(asset);
        }
      }
    }
    await cache.put(url, response);
    onProgress((index + 1) / queue.length);
  }
}

export async function removePacks(): Promise<void> {
  await caches.delete(OFFLINE_CACHE);
}
