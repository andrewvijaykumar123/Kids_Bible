import type { Metadata } from "next";
import { MatchGame } from "@/components/games/match-game";

export const metadata: Metadata = {
  title: "Matching pairs",
  description: "Turn over the cards and match people from the Bible with their stories.",
};

export default function MatchGamePage() {
  return <MatchGame />;
}
