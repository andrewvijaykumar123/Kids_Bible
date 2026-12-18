import type { Metadata } from "next";
import { MemoryTrainer } from "@/components/memory-trainer";

export const metadata: Metadata = {
  title: "Memory verses",
  description: "Learn Bible verses by heart with gentle, spaced practice.",
};

export default function MemoryPage() {
  return <MemoryTrainer />;
}
