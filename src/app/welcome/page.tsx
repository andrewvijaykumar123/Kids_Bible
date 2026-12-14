import type { Metadata } from "next";
import { WelcomeFlow } from "@/components/welcome-flow";
import "@/styles/welcome.css";
import "@/styles/responsive.css";

export const metadata: Metadata = {
  title: "Choose your path",
  description: "Choose the age adaptive journey that fits you best.",
};

export default async function WelcomePage({
  searchParams,
}: {
  searchParams: Promise<{ age?: string }>;
}) {
  const { age } = await searchParams;
  return <WelcomeFlow initialAge={age} />;
}
