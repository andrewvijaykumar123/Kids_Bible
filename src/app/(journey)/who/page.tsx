import type { Metadata } from "next";
import { ReaderPicker } from "@/components/reader-picker";

export const metadata: Metadata = {
  title: "Who's reading?",
  description: "Switch between readers who share this device.",
  robots: { index: false },
};

export default function WhoPage() {
  return <ReaderPicker />;
}
