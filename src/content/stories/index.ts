import { creation } from "./creation";
import { davidAndGoliath } from "./david-and-goliath";
import { goodNeighbour } from "./good-neighbour";
import { goodShepherd } from "./good-shepherd";
import { storm } from "./jesus-calms-storm";
import { easter } from "./the-first-easter";
import type { Story } from "../types";

export const STORIES: readonly Story[] = [
  goodShepherd,
  davidAndGoliath,
  storm,
  goodNeighbour,
  easter,
  creation,
];

export function getStory(slug: string): Story | undefined {
  return STORIES.find((story) => story.slug === slug);
}
