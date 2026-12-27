import { describe, expect, it } from "vitest";
import { BLANKS } from "@/content/games/blanks";
import { GAMES } from "@/content/games/list";
import { BIBLE_PAIRS } from "@/content/games/pairs";
import { CHARACTERS } from "@/content/games/people";
import { SEQUENCES } from "@/content/games/sequences";
import { QUIZ_QUESTIONS } from "@/content/quiz/questions";
import { SCRIPTURES } from "@/content/scriptures";
import { getStory } from "@/content/stories";
import { LIBRARY_CATALOG, getCatalogStory } from "@/content/stories/catalog";
import { withBrief } from "@/content/stories/briefs";
import { AGE_IDS, GAME_IDS } from "@/content/types";
import { BLANK, buildDeck, buildMissingRounds, buildWhoRounds, eventsFor, mixEvents, recordGame, starsForMisses } from "@/lib/games";
import { questionsFor } from "@/lib/quiz";
import { parseProfile, makeProfile } from "@/lib/profile-storage";

const seeded = (seed = 7) => {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
};

describe("game content", () => {
  it("lists every game once", () => {
    expect(GAMES.map((game) => game.id).sort()).toEqual([...GAME_IDS].sort());
  });

  it("links only to stories that exist", () => {
    const slugs = [
      ...CHARACTERS.map((item) => item.slug),
      ...SEQUENCES.map((item) => item.slug),
      ...QUIZ_QUESTIONS.flatMap((item) => item.storySlug ?? []),
    ];
    for (const slug of slugs) expect(getCatalogStory(slug), slug).toBeDefined();
  });

  it("gives every age a varied quiz", () => {
    for (const age of AGE_IDS) expect(questionsFor(QUIZ_QUESTIONS, age).length).toBeGreaterThanOrEqual(20);
  });

  it("hides a word that appears exactly once in its verse", () => {
    for (const blank of BLANKS) {
      const verse = SCRIPTURES.find((item) => item.id === blank.verseId);
      expect(verse, blank.verseId).toBeDefined();
      expect(verse!.text.split(new RegExp(`\\b${blank.word}\\b`, "u")), `${blank.verseId} ${blank.word}`).toHaveLength(2);
      for (const other of blank.others) expect(verse!.text.toLowerCase()).not.toContain(` ${other}`);
    }
  });

  it("has unique ids and distinct events", () => {
    for (const list of [BIBLE_PAIRS, CHARACTERS, SEQUENCES]) expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
    for (const sequence of SEQUENCES) expect(new Set(sequence.events).size).toBe(5);
  });
});

describe("game engine", () => {
  it("deals a complete deck for every age", () => {
    for (const age of AGE_IDS) {
      const deck = buildDeck(BIBLE_PAIRS, age, seeded());
      const counts = new Map<string, number>();
      for (const card of deck) counts.set(card.pairId, (counts.get(card.pairId) ?? 0) + 1);
      expect([...counts.values()].every((n) => n === 2)).toBe(true);
      expect(new Set(deck.map((card) => card.key)).size).toBe(deck.length);
    }
  });

  it("builds fair choice rounds for every age", () => {
    for (const age of AGE_IDS) {
      for (const rounds of [buildWhoRounds(CHARACTERS, age, seeded()), buildMissingRounds(BLANKS, SCRIPTURES, age, seeded())]) {
        expect(rounds).toHaveLength(5);
        expect(new Set(rounds.map((round) => round.id)).size).toBe(5);
        for (const round of rounds) {
          expect(new Set(round.options).size).toBe(round.options.length);
          expect(round.options.length).toBe(age === "3-5" || age === "6-8" ? 3 : 4);
          expect(round.explanation).toContain(round.options[round.answer]);
        }
      }
    }
    expect(buildMissingRounds(BLANKS, SCRIPTURES, "9-12", seeded()).every((round) => round.prompt.includes(BLANK))).toBe(true);
  });

  it("never starts a story in the right order", () => {
    for (const sequence of SEQUENCES) {
      for (const age of AGE_IDS) {
        const events = eventsFor(sequence, age);
        for (let seed = 1; seed < 20; seed += 1) {
          const mixed = mixEvents(events, seeded(seed));
          expect(mixed).not.toEqual(events);
          expect([...mixed].sort()).toEqual([...events].sort());
        }
      }
    }
  });

  it("keeps the best stars and cleans stored records", () => {
    const once = recordGame({}, "match", 3);
    expect(recordGame(once, "match", 1).match).toEqual({ plays: 2, stars: 3 });
    expect(starsForMisses(0, 5)).toBe(3);
    expect(starsForMisses(99, 5)).toBe(1);
    const parsed = parseProfile({ ...makeProfile("6-8"), games: { match: { plays: -1, stars: 9 }, hack: { plays: 1 }, quiz: "x" } });
    expect(parsed?.games).toEqual({ match: { plays: 0, stars: 3 } });
    const older = { ...makeProfile("6-8") } as Record<string, unknown>;
    delete older.games;
    expect(parseProfile(older)?.games).toEqual({});
  });
});

describe("story questions", () => {
  it("ask about the pages just read, with the answer in varied places", () => {
    const places = [0, 0, 0];
    for (const entry of LIBRARY_CATALOG) {
      const story = withBrief(getStory(entry.slug)!);
      for (const age of AGE_IDS) {
        const variant = story.variants[age];
        const quiz = variant.quiz;
        if (!quiz) continue;
        expect(quiz.question, `${entry.slug} ${age}`).not.toMatch(/exploring today/u);
        expect(new Set(quiz.options).size).toBe(3);
        expect(variant.pages.join(" "), `${entry.slug} ${age}`).toContain(quiz.options[quiz.answer]);
        quiz.options.forEach((option, index) => {
          if (index !== quiz.answer) expect(variant.pages.join(" ")).not.toContain(option);
        });
        // Every child sees the wrong answers, so they only come from the gentle hand-written list.
        quiz.options.forEach((option, index) => {
          if (index !== quiz.answer) expect(option).not.toMatch(/kill|dead|die|blood|sword|beat/iu);
        });
        places[quiz.answer] += 1;
      }
    }
    const total = places[0] + places[1] + places[2];
    for (const place of places) expect(place / total).toBeGreaterThan(0.25);
  });
});
