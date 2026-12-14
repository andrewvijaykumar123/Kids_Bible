import {
  BIBLE_BOOKS,
  getBibleBook,
  type BibleBook,
} from "@/content/bible/books";
import { chapterPath, type TranslationId } from "@/content/bible/translations";

export interface BibleVerse {
  number: number;
  text: string;
}

export interface BibleChapter {
  number: number;
  verses: BibleVerse[];
}

export interface BibleBookData {
  code: string;
  slug: string;
  chapters: BibleChapter[];
}

export const BIBLE_TRANSLATION = {
  name: "World English Bible",
  abbreviation: "WEB",
  edition: "2020 stable text",
  license: "Public Domain",
  source: "https://ebible.org/eng-web/",
} as const;

const chapterCache = new Map<string, Promise<BibleChapter>>();

export function bibleChapterDataPath(
  slug: string,
  chapter: number,
  translation: TranslationId = "web",
): string {
  return chapterPath(translation, slug, chapter);
}

export function loadBibleChapter(
  slug: string,
  chapter: number,
  translation: TranslationId = "web",
): Promise<BibleChapter> {
  const key = `${translation}:${slug}:${chapter}`;
  const cached = chapterCache.get(key);
  if (cached) return cached;

  const request = fetch(bibleChapterDataPath(slug, chapter, translation), {
    headers: { Accept: "application/json" },
  }).then(async (response) => {
    if (!response.ok) {
      throw new Error(`Bible text could not be loaded (${response.status}).`);
    }
    const data = (await response.json()) as BibleChapter;
    if (
      data.number !== chapter ||
      !Array.isArray(data.verses) ||
      data.verses.length === 0
    ) {
      throw new Error("Bible text has an unexpected shape.");
    }
    return data;
  });

  chapterCache.set(key, request);
  request.catch(() => chapterCache.delete(key));
  return request;
}

export function prefetchBibleChapter(slug: string, chapter: number): void {
  void loadBibleChapter(slug, chapter).catch(() => {});
}

export function getChapter(
  data: BibleBookData,
  chapterNumber: number,
): BibleChapter | undefined {
  return data.chapters.find((chapter) => chapter.number === chapterNumber);
}

export function clampChapter(book: BibleBook, value: string | number | null | undefined): number {
  const parsed =
    typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(Math.round(parsed), book.chapters);
}

export function formatBibleReference(
  book: BibleBook,
  chapter: number,
  verse?: number,
): string {
  return verse ? `${book.name} ${chapter}:${verse}` : `${book.name} ${chapter}`;
}

export function bookmarkKey(book: BibleBook, chapter: number): string {
  return `${book.slug}:${chapter}`;
}

export interface AdjacentChapter {
  book: BibleBook;
  chapter: number;
}

export function getAdjacentChapter(
  book: BibleBook,
  chapter: number,
  direction: -1 | 1,
): AdjacentChapter | null {
  if (direction === 1) {
    if (chapter < book.chapters) return { book, chapter: chapter + 1 };
    const nextBook = BIBLE_BOOKS.find((item) => item.order === book.order + 1);
    return nextBook ? { book: nextBook, chapter: 1 } : null;
  }

  if (chapter > 1) return { book, chapter: chapter - 1 };
  const previousBook = BIBLE_BOOKS.find((item) => item.order === book.order - 1);
  return previousBook ? { book: previousBook, chapter: previousBook.chapters } : null;
}

export function chapterHref(book: BibleBook, chapter: number): string {
  return `/bible/${book.slug}?chapter=${chapter}`;
}

export function getTestamentBooks(testament: BibleBook["testament"]): BibleBook[] {
  return BIBLE_BOOKS.filter((book) => book.testament === testament);
}

export function getBookBySlug(slug: string): BibleBook | undefined {
  return getBibleBook(slug);
}
