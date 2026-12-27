import type { AgeId, GameId, GameProgress } from "@/content/types";
import type { Blank } from "@/content/games/blanks";
import type { BiblePair } from "@/content/games/pairs";
import type { Character } from "@/content/games/people";
import type { Sequence } from "@/content/games/sequences";

type Random = () => number;

export function shuffle<T>(items: readonly T[], random: Random = Math.random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function recordGame(games: GameProgress, id: GameId, stars: number): GameProgress {
  const previous = games[id] ?? { plays: 0, stars: 0 };
  const earned = Math.max(0, Math.min(3, Math.round(stars)));
  return { ...games, [id]: { plays: previous.plays + 1, stars: Math.max(previous.stars, earned) } };
}

/** Finishing always earns a star; fewer slips earn more. */
export function starsForMisses(misses: number, size: number): number {
  if (misses <= size / 3) return 3;
  return misses <= size ? 2 : 1;
}

export const isLittleAge = (ageId: AgeId) => ageId === "3-5" || ageId === "6-8";

// --- Matching pairs ------------------------------------------------------

export interface PairCard {
  key: string;
  pairId: string;
  emoji: string;
  label: string;
}

const PAIR_COUNT: Record<AgeId, number> = { "3-5": 4, "6-8": 6, "9-12": 6, "13-15": 8, "16-18": 8 };

/** Younger children match two identical pictures; older readers match a person with their story. */
export function buildDeck(pairs: readonly BiblePair[], ageId: AgeId, random: Random = Math.random): PairCard[] {
  const chosen = shuffle(pairs, random).slice(0, PAIR_COUNT[ageId]);
  const same = isLittleAge(ageId);
  return shuffle(
    chosen.flatMap((pair) => [
      { key: `${pair.id}-a`, pairId: pair.id, emoji: same ? pair.emoji : "", label: pair.who },
      { key: `${pair.id}-b`, pairId: pair.id, emoji: pair.emoji, label: same ? pair.who : pair.what },
    ]),
    random,
  );
}

// --- Rounds with choices -------------------------------------------------

export interface ChoiceRound {
  id: string;
  kicker: string;
  prompt: string;
  /** Extra clues, revealed one at a time after the prompt. */
  clues: string[];
  options: string[];
  answer: number;
  explanation: string;
  slug?: string;
}

export const ROUNDS_PER_GAME = 5;

function withOptions(right: string, wrong: readonly string[], random: Random) {
  const options = shuffle([right, ...wrong], random);
  return { options, answer: options.indexOf(right) };
}

export function buildWhoRounds(people: readonly Character[], ageId: AgeId, random: Random = Math.random): ChoiceRound[] {
  const little = isLittleAge(ageId);
  const pool = little ? people.filter((person) => person.level === 1) : people;
  return shuffle(pool, random)
    .slice(0, ROUNDS_PER_GAME)
    .map((person) => {
      const others = shuffle(pool.filter((other) => other.id !== person.id), random).slice(0, little ? 2 : 3);
      // The clues run from hardest to easiest, so the youngest begin with the easiest.
      const clues = little ? [...person.clues].reverse() : person.clues;
      return {
        id: person.id,
        kicker: "Who am I?",
        prompt: clues[0],
        clues: clues.slice(1),
        ...withOptions(person.name, others.map((other) => other.name), random),
        explanation: `${person.name}. Read about it in ${person.scripture}.`,
        slug: person.slug,
      };
    });
}

export interface VerseLike {
  id: string;
  reference: string;
  text: string;
}

export const BLANK = "_____";

export function buildMissingRounds(
  blanks: readonly Blank[],
  verses: readonly VerseLike[],
  ageId: AgeId,
  random: Random = Math.random,
): ChoiceRound[] {
  const rounds: ChoiceRound[] = [];
  const used = new Set<string>();
  for (const blank of shuffle(blanks, random)) {
    const verse = verses.find((item) => item.id === blank.verseId);
    if (!verse || used.has(verse.id)) continue;
    used.add(verse.id);
    rounds.push({
      id: `${blank.verseId}-${blank.word}`,
      kicker: verse.reference,
      prompt: verse.text.replace(blank.word, BLANK),
      clues: [`It starts with “${blank.word[0].toUpperCase()}”.`],
      ...withOptions(blank.word, blank.others.slice(0, isLittleAge(ageId) ? 2 : 3), random),
      explanation: `“${verse.text}” ${verse.reference}`,
    });
    if (rounds.length === ROUNDS_PER_GAME) break;
  }
  return rounds;
}

// --- Story order ---------------------------------------------------------

/** The youngest put the beginning, middle and end in order. */
export function eventsFor(sequence: Sequence, ageId: AgeId): string[] {
  return ageId === "3-5" ? [sequence.events[0], sequence.events[2], sequence.events[4]] : [...sequence.events];
}

/** Mixes the events up, making sure they never start in the right order. */
export function mixEvents(events: readonly string[], random: Random = Math.random): string[] {
  const mixed = shuffle(events, random);
  return mixed.every((event, index) => event === events[index]) ? [...mixed.slice(1), mixed[0]] : mixed;
}
