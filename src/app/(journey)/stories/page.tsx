import type { Metadata } from "next";
import { StoriesView } from "@/components/stories-view";

export const metadata: Metadata = {
  title: "Story library",
  description: "Age-shaped Bible stories that move from wonder to a faithful next step.",
};

export default function StoriesPage() {
  return <StoriesView />;
}
