import type { Metadata } from "next";
import { WhoGame } from "@/components/games/word-games";

export const metadata: Metadata = {
  title: "Who am I?",
  description: "Use the clues to guess the person from the Bible.",
};

export default function WhoGamePage() {
  return <WhoGame />;
}
