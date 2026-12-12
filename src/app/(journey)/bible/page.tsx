import type { Metadata } from "next";
import { BibleBookshelf } from "@/components/bible-bookshelf";

export const metadata: Metadata = {
  title: "Bible",
  description:
    "Read the complete World English Bible with age-appropriate helps, read-aloud, and a caregiver mode for younger children.",
};

export default function BiblePage() {
  return <BibleBookshelf />;
}
