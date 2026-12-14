import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupChallenge } from "@/components/quiz/group-challenge";
import { GROUP_QUIZ_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: "Group Challenge",
  description:
    "A private, grown-up-managed Bible quiz group with aliases and server-verified scores.",
  robots: { index: false, follow: false },
};

export default function GroupQuizPage() {
  if (!GROUP_QUIZ_ENABLED) notFound();
  return <GroupChallenge />;
}
