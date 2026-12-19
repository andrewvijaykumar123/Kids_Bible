import type { Metadata } from "next";
import { Suspense } from "react";
import { CardsEntry } from "@/components/cards-entry";

export const metadata: Metadata = {
  title: "Verse cards",
  description: "Turn a favourite verse into a card to save or share.",
};

export default function CardsPage() {
  return (
    <Suspense fallback={null}>
      <CardsEntry />
    </Suspense>
  );
}
