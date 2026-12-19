import type { Metadata } from "next";
import { PlansList } from "@/components/plans-view";

export const metadata: Metadata = {
  title: "Reading plans",
  description: "Follow the life of Jesus, the Psalms, heroes of faith or the first Christmas, one story a day.",
};

export default function PlansPage() {
  return <PlansList />;
}
