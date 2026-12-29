import manifestJson from "./generated-manifest.json";

export type TraditionId = "protestant" | "catholic" | "orthodox" | "anglican";
export type TranslationId = "web" | "bbe" | "web-c" | "dra" | "kjv" | "brenton";
export const TRADITION_IDS: readonly TraditionId[] = ["protestant", "catholic", "orthodox", "anglican"];

export function isTraditionId(value: unknown): value is TraditionId {
  return typeof value === "string" && (TRADITION_IDS as readonly string[]).includes(value);
}
export type PsalmNumbering = "hebrew" | "greek";
export type CanonTestament = "old" | "new";

export interface CanonBook {
  code: string;
  slug: string;
  name: string;
  testament: CanonTestament;
  section: string;
  chapters: number;
  /** Present only when chapters are not simply 1..chapters (for example Greek Esther additions). */
  chapterNumbers?: number[];
  verses: number;
}

export interface Translation {
  id: TranslationId;
  ebibleId: string;
  name: string;
  abbreviation: string;
  numbering: PsalmNumbering;
  license: string;
  books: CanonBook[];
}

export interface Tradition {
  id: TraditionId;
  label: string;
  /** Translation used per testament and reading level. */
  oldTestament: { simple: TranslationId; standard: TranslationId };
  newTestament: { simple: TranslationId; standard: TranslationId };
}

type ManifestTranslation = Omit<Translation, "id">;
const manifest = manifestJson.translations as unknown as Record<TranslationId, ManifestTranslation>;

export const TRANSLATIONS: Record<TranslationId, Translation> = Object.fromEntries(
  (Object.keys(manifest) as TranslationId[]).map((id) => [id, { id, ...manifest[id] }]),
) as Record<TranslationId, Translation>;

// BBE has no deuterocanon, so younger readers of other traditions use that tradition's standard text there.
export const TRADITIONS: Record<TraditionId, Tradition> = {
  protestant: {
    id: "protestant",
    label: "Protestant",
    oldTestament: { simple: "bbe", standard: "web" },
    newTestament: { simple: "bbe", standard: "web" },
  },
  catholic: {
    id: "catholic",
    label: "Roman Catholic",
    oldTestament: { simple: "web-c", standard: "dra" },
    newTestament: { simple: "web-c", standard: "dra" },
  },
  orthodox: {
    id: "orthodox",
    label: "Eastern Orthodox",
    oldTestament: { simple: "brenton", standard: "brenton" },
    newTestament: { simple: "web", standard: "web" },
  },
  anglican: {
    id: "anglican",
    label: "Anglican",
    oldTestament: { simple: "web", standard: "kjv" },
    newTestament: { simple: "web", standard: "kjv" },
  },
};

export type ReadingLevel = "simple" | "standard";

/** Bibles a family of each denomination can choose between, default first. */
export const TRADITION_BIBLES: Record<TraditionId, readonly TranslationId[]> = {
  protestant: ["web", "kjv", "bbe"],
  catholic: ["dra", "web-c"],
  orthodox: ["brenton"],
  anglican: ["kjv", "web"],
};

export function isTranslationId(value: unknown): value is TranslationId {
  return typeof value === "string" && value in TRANSLATIONS;
}

/** A chosen Bible applies only if the denomination offers it and it covers the testament. */
function chosenBible(
  tradition: TraditionId,
  testament: CanonTestament,
  bible: TranslationId | null | undefined,
): TranslationId | null {
  if (!bible || !TRADITION_BIBLES[tradition].includes(bible)) return null;
  return TRANSLATIONS[bible].books.some((book) => book.testament === testament) ? bible : null;
}

export function translationFor(
  tradition: TraditionId,
  testament: CanonTestament,
  level: ReadingLevel,
  bible?: TranslationId | null,
): TranslationId {
  if (level === "standard") {
    const chosen = chosenBible(tradition, testament, bible);
    if (chosen) return chosen;
  }
  const entry = TRADITIONS[tradition];
  return (testament === "old" ? entry.oldTestament : entry.newTestament)[level];
}

/** Books a tradition shows, in order, each tagged with the translation that supplies it. */
export function booksForTradition(
  tradition: TraditionId,
  level: ReadingLevel,
  bible?: TranslationId | null,
): (CanonBook & { translation: TranslationId })[] {
  const old = translationFor(tradition, "old", level, bible);
  const added = translationFor(tradition, "new", level, bible);
  const keep = (book: CanonBook) => tradition !== "protestant" || book.section !== "Deuterocanon";
  const oldBooks = TRANSLATIONS[old].books.filter((book) => book.testament === "old" && keep(book));
  const newBooks = TRANSLATIONS[added].books.filter((book) => book.testament === "new");
  return [
    ...oldBooks.map((book) => ({ ...book, translation: old })),
    ...newBooks.map((book) => ({ ...book, translation: added })),
  ];
}

export function bookChapterNumbers(book: CanonBook): number[] {
  return book.chapterNumbers ?? Array.from({ length: book.chapters }, (_, index) => index + 1);
}

/** The largest chapter number any translation has for a book; Greek editions go beyond the Hebrew count. */
export function highestChapter(slug: string): number {
  return Math.max(
    0,
    ...Object.values(TRANSLATIONS).flatMap(({ books }) => books.filter((book) => book.slug === slug).flatMap(bookChapterNumbers)),
  );
}

const FALLBACK_ORDER: TranslationId[] = ["kjv", "web-c", "dra", "web", "brenton", "bbe"];

export interface ResolvedSources {
  /** Main text for the book in this tradition. */
  standard: TranslationId;
  /** Simpler text for younger readers; equals `standard` when none exists. */
  simple: TranslationId;
  /** The book as described by the `standard` translation (chapter numbers, verse counts). */
  book: CanonBook;
}

/** Picks the translations that supply `slug` for a tradition, falling back when its canon lacks the book. */
export function resolveSources(
  tradition: TraditionId,
  slug: string,
  bible?: TranslationId | null,
): ResolvedSources | null {
  const has = (id: TranslationId) => TRANSLATIONS[id].books.find((book) => book.slug === slug);
  const testament = Object.values(TRANSLATIONS)
    .map((translation) => translation.books.find((book) => book.slug === slug))
    .find(Boolean)?.testament;
  if (!testament) return null;

  const preferredStandard = translationFor(tradition, testament, "standard", bible);
  const preferredSimple = translationFor(tradition, testament, "simple");
  const standard = [preferredStandard, preferredSimple, ...FALLBACK_ORDER].find((id) => has(id));
  const book = standard ? has(standard) : undefined;
  if (!standard || !book) return null;
  return { standard, simple: has(preferredSimple) ? preferredSimple : standard, book };
}

export function chapterPath(translation: TranslationId, slug: string, chapter: number): string {
  return `/bible/${translation}/${slug}/${chapter}.json`;
}

// Greek (Septuagint/Vulgate) psalm n -> Hebrew psalm(s). Greek 9 spans Hebrew 9-10; Greek 113 spans 114-115.
export function psalmGreekToHebrew(greek: number): number {
  if (greek <= 8 || greek >= 148) return greek;
  if (greek === 9) return 9;
  if (greek <= 112) return greek + 1;
  if (greek === 113) return 114;
  if (greek === 114 || greek === 115) return 116;
  if (greek <= 146) return greek + 1;
  return 147; // Greek 146 and 147 both map into Hebrew 147.
}

/** Hebrew psalm n -> Greek psalm number (first Greek psalm containing it). */
export function psalmHebrewToGreek(hebrew: number): number {
  if (hebrew <= 8 || hebrew >= 148) return hebrew;
  if (hebrew === 9 || hebrew === 10) return 9;
  if (hebrew <= 113) return hebrew - 1;
  if (hebrew === 114 || hebrew === 115) return 113;
  if (hebrew === 116) return 114;
  if (hebrew <= 146) return hebrew - 1;
  return 146; // Hebrew 147 spans Greek 146-147.
}

/** Psalm chapter to open in `target` numbering, given a chapter written in `source` numbering. */
export function convertPsalm(chapter: number, source: PsalmNumbering, target: PsalmNumbering): number {
  if (source === target) return chapter;
  return source === "greek" ? psalmGreekToHebrew(chapter) : psalmHebrewToGreek(chapter);
}
