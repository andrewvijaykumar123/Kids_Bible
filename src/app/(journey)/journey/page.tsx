import type { Metadata } from "next";
import { JourneyView } from "@/components/journey-view";

export const metadata: Metadata = {
  title: "My journey",
  description: "Your streak calendar, badges, garden and progress through the Bible.",
};

export default function JourneyPage() {
  return <JourneyView />;
}
