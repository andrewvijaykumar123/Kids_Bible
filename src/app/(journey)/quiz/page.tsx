import type { Metadata } from "next";
import { QuizGame } from "@/components/quiz-game";

export const metadata: Metadata = {
  title: "Bible Quest",
  description: "An adaptive, age-shaped Bible quiz adventure with private device scoring.",
};

export default function QuizPage() {
  return <QuizGame />;
}
