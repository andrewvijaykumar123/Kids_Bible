import { readFile } from "node:fs/promises";
import path from "node:path";
import { getAgeBand } from "@/content/ages";
import {
  SECTION_GUIDES,
  getBibleBook,
  type BibleBook,
} from "@/content/bible/books";
import { getGlossaryEntry } from "@/content/bible/glossary";
import { getScenario } from "@/content/scenarios";
import { getStory } from "@/content/stories";
import type { AiCuratedFallback, AiRequest, AiWorkerContext } from "@/lib/ai/contracts";
import type { BibleBookData, BibleVerse } from "@/lib/bible";

interface StoredChapter {
  number: number;
  verses: BibleVerse[];
}

interface BuiltAiContext {
  context: AiWorkerContext;
  curated: AiCuratedFallback;
}

const bibleCache = new Map<string, BibleBookData>();

async function loadBibleBook(slug: string): Promise<BibleBookData | null> {
  const cached = bibleCache.get(slug);
  if (cached) return cached;
  try {
    const file = path.join(process.cwd(), "public", "bible-data", `${slug}.json`);
    const data = JSON.parse(await readFile(file, "utf8")) as BibleBookData;
    bibleCache.set(slug, data);
    return data;
  } catch {
    return null;
  }
}

function findChapter(data: BibleBookData, chapterNumber: number): StoredChapter | undefined {
  return data.chapters.find((chapter) => chapter.number === chapterNumber);
}

function excerptFromVerses(verses: BibleVerse[]): string {
  return verses
    .map((verse) => `${verse.number}. ${verse.text}`)
    .join("\n")
    .slice(0, 3200);
}

function passageReference(book: BibleBook, chapter: number, verses: BibleVerse[]): string {
  if (verses.length === 0) return `${book.name} ${chapter}`;
  return `${book.name} ${chapter}:${verses[0].number}-${verses[verses.length - 1].number}`;
}

function bookContext(book: BibleBook): string {
  return [book.context, book.contentNote ? `Content note: ${book.contentNote}` : ""]
    .filter(Boolean)
    .join(" ");
}

async function buildPassageContext(
  request: Extract<AiRequest, { feature: "passage_help" }>,
): Promise<BuiltAiContext | null> {
  const book = getBibleBook(request.bookSlug);
  if (!book) return null;
  const data = await loadBibleBook(book.slug);
  if (!data) return null;
  const chapter = findChapter(data, request.chapter);
  if (!chapter) return null;

  const lastVerse = chapter.verses.at(-1)?.number ?? 1;
  const focusVerse = Math.min(request.verse, lastVerse);
  const start = Math.max(1, focusVerse - 2);
  const end = Math.min(lastVerse, focusVerse + 3);
  const verses = chapter.verses.filter((verse) => verse.number >= start && verse.number <= end);
  if (verses.length === 0) return null;

  const age = getAgeBand(request.ageId);
  const reference = passageReference(book, request.chapter, verses);
  const focusMap = {
    context: "Explain what is happening in this passage and one important idea.",
    meaning: "Explain the main meaning of this passage in plain language.",
    apply: "Suggest one safe, concrete way a child or teenager could respond to this passage.",
  } as const;

  return {
    context: {
      feature: request.feature,
      ageId: request.ageId,
      readingTier: age.readingTier,
      title: `${book.name} ${request.chapter}`,
      reference,
      excerpt: excerptFromVerses(verses),
      context: `${bookContext(book)} Section: ${book.section}.`,
      allowedRefs: verses.map((verse) => `${book.name} ${request.chapter}:${verse.number}`),
      focus: focusMap[request.focus],
    },
    curated: {
      title: reference,
      summary: age.readingTier === "little" ? book.intro : book.context,
      question: SECTION_GUIDES[book.section][age.readingTier],
      action:
        age.readingTier === "little"
          ? "Read the verses again together and ask what you noticed about God."
          : "Read the passage slowly, name one thing you notice, and take it to a trusted adult or in prayer.",
    },
  };
}

async function buildWordContext(
  request: Extract<AiRequest, { feature: "word_help" }>,
): Promise<BuiltAiContext | null> {
  const book = getBibleBook(request.bookSlug);
  if (!book) return null;
  const entry = getGlossaryEntry(request.word);
  if (!entry) return null;
  const data = await loadBibleBook(book.slug);
  if (!data) return null;
  const chapter = findChapter(data, request.chapter);
  if (!chapter) return null;
  const verse = chapter.verses.find((item) => item.number === request.verse);
  if (!verse) return null;

  const wordPattern = new RegExp(
    `\\b${request.word.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}\\b`,
    "iu",
  );
  if (!wordPattern.test(verse.text)) return null;

  const reference = `${book.name} ${request.chapter}:${verse.number}`;
  const age = getAgeBand(request.ageId);
  return {
    context: {
      feature: request.feature,
      ageId: request.ageId,
      readingTier: age.readingTier,
      title: request.word,
      reference,
      excerpt: verse.text,
      context: `${bookContext(book)} The selected word is "${request.word}".`,
      allowedRefs: [reference],
      focus: `Explain "${request.word}" as it is used in this verse.`,
      glossaryTerm: entry.term,
      glossaryDefinition: age.readingTier === "little" ? entry.little : entry.definition,
    },
    curated: {
      title: entry.term,
      summary: age.readingTier === "little" ? entry.little : entry.definition,
      question: `What does "${entry.term}" help you notice in this verse?`,
      action: "Read the verse again and say what it means in your own words.",
    },
  };
}

async function buildStoryContext(
  request: Extract<AiRequest, { feature: "story_help" }>,
): Promise<BuiltAiContext | null> {
  const story = getStory(request.storySlug);
  if (!story) return null;
  const age = getAgeBand(request.ageId);
  const variant = story.variants[request.ageId];
  const refs = story.scripture
    .split(/[·,]/u)
    .map((ref) => ref.trim())
    .filter(Boolean);
  const compactStory = `${story.summary}\n\n${variant.pages.slice(0, 2).join("\n")}`.slice(
    0,
    1800,
  );
  return {
    context: {
      feature: request.feature,
      ageId: request.ageId,
      readingTier: age.readingTier,
      title: story.title,
      reference: story.scripture,
      excerpt: compactStory,
      context: `Theme: ${story.theme}. Keep the response within the supplied story and its Scripture reference.`,
      allowedRefs: refs.length > 0 ? refs : [story.scripture],
      focus: "Offer one fresh wonder question and one gentle practice drawn from this story.",
    },
    curated: {
      title: story.subtitle,
      summary: story.summary,
      question: variant.wonder,
      action: variant.practice,
    },
  };
}

async function buildCompanionContext(
  request: Extract<AiRequest, { feature: "companion_followup" }>,
): Promise<BuiltAiContext | null> {
  const scenario = getScenario(request.topicId);
  if (!scenario) return null;
  const age = getAgeBand(request.ageId);
  const variant = scenario.variants[request.ageId];
  return {
    context: {
      feature: request.feature,
      ageId: request.ageId,
      readingTier: age.readingTier,
      title: scenario.title,
      reference: scenario.scripture.reference,
      excerpt: scenario.scripture.text,
      context: `${scenario.summary} A curated response already said: ${variant.empathy} Suggested practice: ${variant.practice}`,
      allowedRefs: [scenario.scripture.reference],
      question: request.question,
      focus: "Respond to the young person's follow up question without starting a long conversation.",
    },
    curated: {
      title: scenario.title,
      summary: variant.empathy,
      question: variant.prompt,
      action: variant.practice,
    },
  };
}

export async function buildAiContext(request: AiRequest): Promise<BuiltAiContext | null> {
  switch (request.feature) {
    case "passage_help":
      return buildPassageContext(request);
    case "word_help":
      return buildWordContext(request);
    case "story_help":
      return buildStoryContext(request);
    case "companion_followup":
      return buildCompanionContext(request);
    default:
      return null;
  }
}


