import { describe, expect, it } from "vitest";
import { PROP_FACTS } from "@/content/prop-facts";
import { buildScramble, isNextWord } from "@/lib/scramble";

describe("verse scramble", () => {
  const verse = "When I am afraid, I will put my trust in you.";

  it("keeps every word and never starts solved", () => {
    const round = buildScramble(verse, 3);
    expect(round.bank).toHaveLength(round.answer.length);
    expect(round.bank.map((t) => t.id).sort((a, b) => a - b)).toEqual(round.answer.map((t) => t.id));
    expect(round.bank.some((tile, i) => tile.id !== i)).toBe(true);
    expect(buildScramble(verse, 3)).toEqual(round);
  });

  it("accepts repeated words in any matching position", () => {
    const round = buildScramble(verse, 1);
    const secondI = round.answer[4];
    expect(isNextWord(round, 1, secondI)).toBe(true);
    expect(isNextWord(round, 0, round.answer[1])).toBe(false);
    expect(isNextWord(round, 99, round.answer[0])).toBe(false);
  });
});

describe("scene discovery facts", () => {
  it("gives every object a label, a fact, and a reference", () => {
    for (const [id, fact] of Object.entries(PROP_FACTS)) {
      expect(fact.label, id).toBeTruthy();
      expect(fact.fact.length, id).toBeGreaterThan(20);
      expect(fact.reference, id).toMatch(/\d/);
    }
  });
});
