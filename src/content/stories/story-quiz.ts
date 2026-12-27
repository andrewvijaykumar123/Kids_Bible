import { stableIndex } from "@/lib/utils";
import type { AgeId, StoryQuiz } from "../types";

/**
 * Wrong answers offered beside the right one. They are written by hand because every child sees
 * them: gentle, well-known moments only. Each is skipped when a story mentions one of its words.
 */
const OTHER_MOMENTS: readonly [text: string, words: readonly string[]][] = [
  ["Noah builds a big ark for his family and the animals.", ["Noah", "ark"]],
  ["Moses hears God speak from a burning bush.", ["Moses"]],
  ["Joseph is given a special coat by his father.", ["Joseph", "Jacob"]],
  ["Young David plays the harp and looks after his father’s sheep.", ["David", "Saul"]],
  ["Daniel keeps praying three times every day.", ["Daniel", "Babylon"]],
  ["Jonah sails away from Nineveh and a storm begins.", ["Jonah", "Nineveh"]],
  ["Ruth gathers grain in the fields to feed Naomi.", ["Ruth", "Boaz", "Naomi"]],
  ["Queen Esther speaks to the king to help her people.", ["Esther", "Mordecai"]],
  ["Ravens bring Elijah bread and meat beside a stream.", ["Elijah", "ravens"]],
  ["Zacchaeus climbs a tree to see over the crowd.", ["Zacchaeus", "Jericho"]],
  ["Solomon asks God for wisdom to lead the people well.", ["Solomon"]],
  ["Nehemiah helps the people mend the city wall.", ["Nehemiah", "wall"]],
  ["Samuel hears someone call his name in the night.", ["Samuel", "Eli"]],
  ["Lydia opens her home to Paul and his friends.", ["Lydia", "Paul", "Philippi"]],
  ["Wise men follow a bright star from the east.", ["star", "Magi", "Herod", "Bethlehem"]],
  ["A boy shares five loaves and two fish.", ["loaves", "bread"]],
];

/** A sentence only works as an answer when it makes sense away from its story. */
function standsAlone(sentence: string): boolean {
  return (
    sentence.length >= 30 &&
    sentence.length <= 170 &&
    !/^(?:He|She|They|It|His|Her|Their|This|That|Then|But|And|So|There)\b/u.test(sentence) &&
    !/["‘’“”]|(?:^|\s)'/u.test(sentence)
  );
}

/** Asks what belongs to the story the child has just read, using a sentence from its own pages. */
export function storyQuiz(
  story: { slug: string; title: string; scripture: string; summary: string },
  pages: readonly string[],
  toSentences: (text: string) => string[],
  ageId: AgeId,
): StoryQuiz | null {
  const own = pages.flatMap(toSentences);
  const right = own.find(standsAlone) ?? own.find((sentence) => sentence.length <= 170) ?? own[0];
  if (!right) return null;

  const told = `${story.title} ${story.summary} ${pages.join(" ")}`.toLowerCase();
  const others = OTHER_MOMENTS.filter(([, words]) => !words.some((word) => new RegExp(`\\b${word}\\b`, "iu").test(told)));
  const seed = `${story.slug}:${ageId}`;
  const first = stableIndex(seed, others.length);
  const second = (first + 1 + stableIndex(`${seed}:second`, others.length - 1)) % others.length;

  const answer = stableIndex(`${seed}:place`, 3);
  const options = [others[first][0], others[second][0]];
  options.splice(answer, 0, right);
  return {
    question: `Which of these is part of “${story.title}”?`,
    options,
    answer,
    explanation: `${right} You can read it in ${story.scripture}.`,
  };
}
