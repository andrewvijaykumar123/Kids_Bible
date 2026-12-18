import type { Metadata } from "next";
import { BedtimeRoutine } from "@/components/bedtime-routine";

export const metadata: Metadata = {
  title: "Bedtime",
  description: "A calm wind-down with a promise, a prayer, and a sleep timer.",
};

export default function BedtimePage() {
  return <BedtimeRoutine />;
}
