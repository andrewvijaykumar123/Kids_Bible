import type { Metadata } from "next";
import { CompanionView } from "@/components/companion-view";

export const metadata: Metadata = {
  title: "What’s on your heart?",
  description: "Structured, age appropriate biblical guidance for the real moments of life.",
};

export default async function CompanionPage({
  searchParams,
}: {
  searchParams: Promise<{ topic?: string }>;
}) {
  const { topic } = await searchParams;
  return <CompanionView initialTopic={topic} />;
}
