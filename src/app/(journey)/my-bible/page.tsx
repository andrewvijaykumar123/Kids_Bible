import type { Metadata } from "next";
import { MyBible } from "@/components/my-bible";

export const metadata: Metadata = {
  title: "My Bible",
  description: "Your highlights, notes, bookmarks and reading plans.",
};

export default function MyBiblePage() {
  return <MyBible />;
}
