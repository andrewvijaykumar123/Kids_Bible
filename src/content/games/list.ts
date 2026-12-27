import type { GameId } from "../types";

export interface GameInfo {
  id: GameId;
  href: string;
  emoji: string;
  title: string;
  blurb: string;
}

export const GAMES: readonly GameInfo[] = [
  { id: "quiz", href: "/quiz", emoji: "💡", title: "Bible quiz", blurb: "Six questions, two tries each, and a hint when you want one." },
  { id: "match", href: "/games/match", emoji: "🃏", title: "Matching pairs", blurb: "Turn over the cards and find the Bible friends that belong together." },
  { id: "who", href: "/games/who", emoji: "🕵️", title: "Who am I?", blurb: "Listen to the clues and guess the person from the Bible." },
  { id: "order", href: "/games/order", emoji: "🧩", title: "Story order", blurb: "What came first? Put a Bible story back in order." },
  { id: "missing", href: "/games/missing", emoji: "🔍", title: "Missing word", blurb: "A word has slipped out of the verse. Can you put it back?" },
  { id: "scramble", href: "/scramble", emoji: "🔀", title: "Verse scramble", blurb: "Tap the mixed-up words to rebuild a whole verse." },
];
