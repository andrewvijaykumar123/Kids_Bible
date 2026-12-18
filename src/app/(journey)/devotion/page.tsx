import type { Metadata } from "next";
import { FamilyDevotion } from "@/components/family-devotion";

export const metadata: Metadata = {
  title: "Family devotion",
  description: "A short, printable devotion for families to share together.",
};

export default function DevotionPage() {
  return <FamilyDevotion />;
}
