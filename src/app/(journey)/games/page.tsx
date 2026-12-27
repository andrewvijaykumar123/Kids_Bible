import type { Metadata } from "next";
import { GamesHub } from "@/components/games/games-hub";

export const metadata: Metadata = {
  title: "Bible games",
  description: "Gentle Bible games for children: a quiz, matching pairs, story order and more, with no timers or rankings.",
};

export default function GamesHubPage() {
  return <GamesHub />;
}
