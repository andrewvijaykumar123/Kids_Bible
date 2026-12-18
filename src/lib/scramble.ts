import { normalizeWord, tokenize } from "@/lib/memory";

export interface ScrambleTile {
  id: number;
  text: string;
}

export interface ScrambleRound {
  /** The verse words in order, so tile ids match their position. */
  answer: ScrambleTile[];
  bank: ScrambleTile[];
}

function rng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

/** Splits a verse into word tiles and shuffles them, making sure the bank never starts solved. */
export function buildScramble(verse: string, seed: number): ScrambleRound {
  const answer = tokenize(verse)
    .filter((t) => t.word)
    .map((t, id) => ({ id, text: t.text }));
  const random = rng(seed);
  let bank = [...answer];
  for (let attempt = 0; attempt < 5; attempt += 1) {
    bank = [...answer];
    for (let i = bank.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [bank[i], bank[j]] = [bank[j], bank[i]];
    }
    if (answer.length < 3 || bank.some((tile, i) => tile.id !== i)) break;
  }
  return { answer, bank };
}

/** A tile is right when it is the next word, or any word that reads the same (repeated words). */
export function isNextWord(round: ScrambleRound, placed: number, tile: ScrambleTile): boolean {
  const expected = round.answer[placed];
  return Boolean(expected) && normalizeWord(expected.text) === normalizeWord(tile.text);
}
