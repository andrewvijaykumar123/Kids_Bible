import type { Metadata } from "next";
import { QuizGame } from "@/components/quiz-game";

export const metadata: Metadata = {
  title: "Quiz",
  description: "A gentle Bible quiz with two tries, hints, and no timers or rankings.",
};

export default function QuizPage() {
  return <QuizGame />;
}
