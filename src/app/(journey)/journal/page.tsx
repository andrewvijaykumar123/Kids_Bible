import type { Metadata } from "next";
import { JournalView } from "@/components/journal-view";

export const metadata: Metadata = {
  title: "Prayer journal",
  description: "A private place to write prayers, thanks and questions.",
  robots: { index: false, follow: false },
};

export default function JournalPage() {
  return <JournalView />;
}
