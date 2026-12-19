"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";

const VerseCards = dynamic(() => import("@/components/verse-cards").then((m) => m.VerseCards), {
  ssr: false,
  loading: () => <div className="content-loading" role="status">Preparing your card…</div>,
});

export function CardsEntry() {
  const id = useSearchParams().get("verse") ?? undefined;
  return <VerseCards initialId={id} />;
}
