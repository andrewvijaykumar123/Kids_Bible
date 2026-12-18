import type { Metadata } from "next";
import { VerseScramble } from "@/components/verse-scramble";

export const metadata: Metadata = {
  title: "Verse scramble",
  description: "Rebuild Bible verses by tapping the words in order.",
};

export default function ScramblePage() {
  return <VerseScramble />;
}
