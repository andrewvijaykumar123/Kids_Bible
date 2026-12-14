import type { Metadata } from "next";
import { BibleBookshelf } from "@/components/bible-bookshelf";

export const metadata: Metadata = {
  title: "Bible",
  description:
    "Read the complete Bible with a simpler Bible in Basic English reading for ages 3 to 12, the World English Bible for older readers, read aloud, and a caregiver mode for younger children.",
};

export default function BiblePage() {
  return <BibleBookshelf />;
}