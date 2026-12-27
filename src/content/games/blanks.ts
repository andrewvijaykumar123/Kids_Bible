export interface Blank {
  verseId: string;
  /** Must appear exactly once in the verse text. */
  word: string;
  others: readonly [string, string, string];
}

export const BLANKS: readonly Blank[] = [
  { verseId: "psalm-23", word: "shepherd", others: ["farmer", "soldier", "builder"] },
  { verseId: "psalm-56", word: "afraid", others: ["hungry", "asleep", "early"] },
  { verseId: "psalm-56", word: "trust", others: ["lamp", "coat", "bread"] },
  { verseId: "isaiah-41", word: "strengthen", others: ["forget", "follow", "count"] },
  { verseId: "philippians-4", word: "anxious", others: ["joyful", "thankful", "gentle"] },
  { verseId: "philippians-4", word: "peace", others: ["house", "mountain", "garden"] },
  { verseId: "matthew-11", word: "rest", others: ["gold", "rules", "work"] },
  { verseId: "psalm-139", word: "wonderfully", others: ["quickly", "secretly", "sadly"] },
  { verseId: "proverbs-3", word: "heart", others: ["house", "money", "voice"] },
  { verseId: "proverbs-3", word: "paths", others: ["walls", "boats", "clothes"] },
  { verseId: "john-14", word: "heart", others: ["family", "city", "garden"] },
  { verseId: "1-john-4", word: "loved", others: ["counted", "forgot", "painted"] },
  { verseId: "micah-6", word: "mercy", others: ["winning", "treasure", "feasting"] },
  { verseId: "micah-6", word: "humbly", others: ["proudly", "loudly", "angrily"] },
  { verseId: "1-peter-5", word: "worries", others: ["coins", "nets", "crowns"] },
  { verseId: "psalm-34", word: "broken", others: ["proud", "sleepy", "golden"] },
];
