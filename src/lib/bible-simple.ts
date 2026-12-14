import { loadBibleChapter, type BibleChapter } from "@/lib/bible";

export const SIMPLE_BIBLE_TRANSLATION = {
  name: "Bible in Basic English",
  abbreviation: "BBE",
  edition: "1965",
  license: "Public Domain (United States)",
  source: "https://ebible.org/engBBE/",
} as const;

export function loadSimpleBibleChapter(slug: string, chapter: number): Promise<BibleChapter> {
  return loadBibleChapter(slug, chapter, "bbe");
}
