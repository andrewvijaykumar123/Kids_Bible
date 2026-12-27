import type { AgeId, Story } from "../../types";
import { storyQuiz } from "../story-quiz";
import { BRIEFS_ACTS_LETTERS } from "./acts-letters";
import { BRIEFS_GENESIS_EXODUS } from "./genesis-exodus";
import { BRIEFS_GOSPELS } from "./gospels";
import { BRIEFS_HISTORY } from "./history-poetry";
import { BRIEFS_MORE_NT } from "./more-nt";
import { BRIEFS_MORE_OT } from "./more-ot";
import { BRIEFS_PROPHETS } from "./prophets";

export const BRIEFS: Readonly<Record<string, string>> = {
  ...BRIEFS_GENESIS_EXODUS,
  ...BRIEFS_HISTORY,
  ...BRIEFS_PROPHETS,
  ...BRIEFS_GOSPELS,
  ...BRIEFS_ACTS_LETTERS,
  ...BRIEFS_MORE_OT,
  ...BRIEFS_MORE_NT,
};

export function getBrief(slug: string): string | undefined {
  return BRIEFS[slug];
}

const TARGET_WORDS_PER_PAGE = 48;

const wordCount = (text: string) => text.split(/\s+/u).filter(Boolean).length;

/** Splits a summary at sentence ends into two to four reading pages of similar length. */
export function briefToPages(brief: string): string[] {
  const sentences = brief.match(/[^.!?]+(?:[.!?]+['"\u2019\u201d)]*|$)/gu)?.map((s) => s.trim()).filter(Boolean) ?? [brief];
  const total = wordCount(brief);
  const pages = Math.min(4, Math.max(2, Math.round(total / TARGET_WORDS_PER_PAGE)));
  if (sentences.length < pages) return [brief];
  const goal = total / pages;
  const out: string[] = [];
  let current: string[] = [];
  let words = 0;
  sentences.forEach((sentence, index) => {
    current.push(sentence);
    words += wordCount(sentence);
    const next = sentences[index + 1] ? wordCount(sentences[index + 1]) : 0;
    const remainingSentences = sentences.length - index - 1;
    const remainingPages = pages - out.length - 1;
    if (out.length < pages - 1 && words + next / 2 >= goal && remainingSentences >= remainingPages) {
      out.push(current.join(" "));
      current = [];
      words = 0;
    }
  });
  if (current.length) out.push(current.join(" "));
  return out;
}

function sentencesOf(text: string): string[] {
  return text.match(/[^.!?]+[.!?]+['"\u2019\u201d)]*/gu)?.map((sentence) => sentence.trim()) ?? [text];
}

const LITTLE_MAX_WORDS = 20;
/** A slightly long whole sentence is kinder than a broken one or a missing page. */
const LITTLE_FALLBACK_WORDS = 32;

const isShort = (sentence: string) => wordCount(sentence) <= LITTLE_MAX_WORDS;

/** Ends a long sentence at a point where the words before it still make a whole sentence. */
function shorten(sentence: string): string | null {
  if (isShort(sentence)) return sentence;
  if (/^(?:Just as|When|While|After|Although|As|Because|Before|If|Once|Since|Though|Until)\b/u.test(sentence)) return null;
  const head = sentence.split(/\s+/u).slice(0, LITTLE_MAX_WORDS + 1).join(" ");
  const cut = [...head.matchAll(/;\s|,\s(?=(?:and|but|so|while|because|for|until|where|who)\s)/gu)].at(-1)?.index ?? 0;
  // A cut inside a quotation would leave it open.
  const start = head.slice(0, cut);
  return cut > 25 && !/(?:^|\s)['"\u2018\u201c]/u.test(start) ? `${start}.` : null;
}

/** Ages 3-5: the opening two sentences and the closing one, one short whole sentence per page. */
export function briefToLittlePages(brief: string): string[] {
  const whole = sentencesOf(brief);
  const short = whole.map(shorten);
  const enough = short.filter((text) => text !== null).length >= Math.min(3, whole.length);
  const sentences = enough ? short : short.map((text, i) => text ?? (wordCount(whole[i]) <= LITTLE_FALLBACK_WORDS ? whole[i] : null));
  const wanted = sentences.length <= 3 ? sentences.map((_, i) => i) : [0, 1, sentences.length - 1];
  const chosen = new Set<number>();
  for (const index of wanted) {
    // When a sentence cannot be shortened, the nearest one that can takes its place.
    const nearest = sentences
      .map((text, i) => ({ text, i }))
      .filter(({ text, i }) => text !== null && !chosen.has(i))
      .sort((x, y) => Math.abs(x.i - index) - Math.abs(y.i - index))[0];
    if (nearest) chosen.add(nearest.i);
  }
  const pages = [...chosen].sort((x, y) => x - y).map((i) => sentences[i]!);
  return pages.length ? pages : [whole[0]];
}

/** Shows each story as its summary, split into short pages; ages 3-5 get a shorter, gentler version. */
export function withBrief(story: Story): Story {
  const brief = getBrief(story.slug);
  if (!brief) return story;
  const pages = briefToPages(brief);
  const littlePages = briefToLittlePages(brief);
  const variants = Object.fromEntries(
    Object.entries(story.variants).map(([age, variant]) => {
      const shown = age === "3-5" ? littlePages : pages;
      // Handwritten stories keep their own question; the others ask about the pages just read.
      const quiz = variant.quiz && (storyQuiz({ ...story, summary: brief }, shown, sentencesOf, age as AgeId) ?? variant.quiz);
      return [age, { ...variant, pages: shown, ...(quiz ? { quiz } : {}) }];
    }),
  ) as Story["variants"];
  return { ...story, summary: brief, variants };
}
