import type { BibleChapter, BibleVerse } from "@/lib/bible";

export const SIMPLE_BIBLE_TRANSLATION = {
  name: "Bible in Basic English",
  abbreviation: "BBE",
  edition: "1965",
  license: "Public Domain (United States)",
  source: "https://ebible.org/engBBE/",
} as const;

interface BbeResponse {
  verses?: Array<{ verse?: unknown; number?: unknown; text?: unknown }>;
}

export function normalizeBbeVerses(raw: unknown): BibleVerse[] {
  if (!raw || typeof raw !== "object") return [];
  const verses = (raw as BbeResponse).verses;
  if (!Array.isArray(verses)) return [];

  const byNumber = new Map<number, string>();
  for (const item of verses) {
    if (!item || typeof item !== "object") continue;
    const number = Number(item.verse ?? item.number);
    const text =
      typeof item.text === "string"
        ? item.text.replace(/<[^>]*>/gu, " ").replace(/\s+/gu, " ").trim()
        : "";
    if (Number.isInteger(number) && number > 0 && text) byNumber.set(number, text);
  }

  return [...byNumber.entries()]
    .sort(([a], [b]) => a - b)
    .map(([number, text]) => ({ number, text }));
}

export function simpleBibleChapterPath(slug: string, chapter: number): string {
  return `/bible-simple/${slug}/${chapter}`;
}

export async function loadSimpleBibleChapter(
  slug: string,
  chapter: number,
  signal?: AbortSignal,
): Promise<BibleChapter> {
  const response = await fetch(simpleBibleChapterPath(slug, chapter), {
    headers: { Accept: "application/json" },
    signal,
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Simple reading could not be loaded (${response.status}).`);
  }
  const raw = (await response.json()) as unknown;
  const verses = normalizeBbeVerses(raw);
  if (verses.length === 0) throw new Error("Simple reading has an unexpected shape.");
  return { number: chapter, verses };
}
