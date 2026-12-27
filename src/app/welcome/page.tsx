import type { Metadata } from "next";
import { WelcomeFlow } from "@/components/welcome-flow";

export const metadata: Metadata = {
  title: "Choose your path",
  description: "Choose the age-adaptive journey that fits you best.",
};

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ age?: string; new?: string }>;
}) {
  const { age, new: addChild } = await searchParams;
  return <WelcomeFlow initialAge={age} addChild={addChild === "1"} />;
}
