import type { Metadata } from "next";
import { MissingGame } from "@/components/games/word-games";

export const metadata: Metadata = {
  title: "Missing word",
  description: "Find the word that is missing from the Bible verse.",
};

export default function MissingGamePage() {
  return <MissingGame />;
}
