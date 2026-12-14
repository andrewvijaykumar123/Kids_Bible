import type { Metadata } from "next";
import { TodayView } from "@/components/today-view";

export const metadata: Metadata = {
  title: "Today",
  description: "Your age shaped moment of Scripture, story, and real life faith.",
};

export default function HomePage() {
  return <TodayView />;
}
