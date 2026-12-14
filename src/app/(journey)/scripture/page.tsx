import type { Metadata } from "next";
import { ScriptureView } from "@/components/scripture-view";

export const metadata: Metadata = {
  title: "Scripture",
  description: "A calm, age shaped collection of Bible promises to read and carry.",
};

export default function ScripturePage() {
  return <ScriptureView />;
}
