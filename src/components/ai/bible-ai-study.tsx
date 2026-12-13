"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoading, AiResponseView } from "@/components/ai/ai-response";
import { useAiEnabled } from "@/components/ai/use-ai-enabled";
import type { BibleBook } from "@/content/bible/books";
import type { AgeId, ReadingTier } from "@/content/types";
import { requestAi } from "@/lib/ai/client";
import type { AiApiResponse } from "@/lib/ai/contracts";
import { AI_HELPERS_ENABLED } from "@/lib/ai/flags";

type PassageFocus = "context" | "meaning" | "apply";

export function BibleAiStudy({
  book,
  chapter,
  verseCount,
  ageId,
  readingTier,
}: {
  book: BibleBook;
  chapter: number;
  verseCount: number;
  ageId: AgeId;
  readingTier: ReadingTier;
}) {
  const [verse, setVerse] = useState(1);
  const [result, setResult] = useState<AiApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const aiEnabled = useAiEnabled("helpers", AI_HELPERS_ENABLED);

  useEffect(() => () => controller.current?.abort(), []);

  if (!aiEnabled) return null;

  const run = async (focus: PassageFocus) => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    setError(false);
    setResult(null);
    try {
      const response = await requestAi(
        {
          feature: "passage_help",
          ageId,
          bookSlug: book.slug,
          chapter,
          verse,
          focus,
        },
        next.signal,
      );
      setResult(response);
    } catch (reason) {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const isLittle = readingTier === "little";
  return (
    <section className="ai-study-card" aria-labelledby="ai-study-title">
      <div className="ai-study-heading">
        <span className="ai-study-icon"><Sparkles size={20} /></span>
        <div>
          <span className="ai-kicker">{isLittle ? "Grown-up & me" : "AI study help"}</span>
          <h2 id="ai-study-title">{isLittle ? "Make a family guide" : "Take a closer look"}</h2>
          <p>
            {isLittle
              ? "A short guide for reading this passage together. A grown-up should lead."
              : "Choose a verse and a question. The helper uses only this passage and your age band."}
          </p>
        </div>
      </div>

      <div className="ai-study-controls">
        <label className="ai-verse-select">
          <span>Verse</span>
          <select value={verse} onChange={(event) => setVerse(Number(event.target.value))}>
            {Array.from({ length: verseCount }, (_, index) => index + 1).map((number) => (
              <option value={number} key={number}>{number}</option>
            ))}
          </select>
        </label>
        <div className="ai-prompt-chips" role="group" aria-label="Study question">
          {isLittle ? (
            <button type="button" disabled={loading} onClick={() => run("context")}>Make a family guide</button>
          ) : (
            <>
              <button type="button" disabled={loading} onClick={() => run("context")}>What is happening?</button>
              <button type="button" disabled={loading} onClick={() => run("meaning")}>What does it mean?</button>
              <button type="button" disabled={loading} onClick={() => run("apply")}>What can I do?</button>
            </>
          )}
        </div>
      </div>

      {loading && <AiLoading />}
      {error && (
        <div className="ai-inline-error" role="alert">
          The study helper did not connect. The chapter notes and questions still work.
          <button className="text-button" type="button" onClick={() => run("meaning")}>Try again</button>
        </div>
      )}
      {result && <AiResponseView response={result} onRetry={() => run("meaning")} />}
    </section>
  );
}
