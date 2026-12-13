"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoading, AiResponseView } from "@/components/ai/ai-response";
import { useAiEnabled } from "@/components/ai/use-ai-enabled";
import type { AgeId } from "@/content/types";
import { requestAi } from "@/lib/ai/client";
import type { AiApiResponse } from "@/lib/ai/contracts";
import { AI_HELPERS_ENABLED } from "@/lib/ai/flags";

export function AiWordHelp({
  word,
  bookSlug,
  chapter,
  verse,
  ageId,
}: {
  word: string;
  bookSlug: string;
  chapter: number;
  verse: number;
  ageId: AgeId;
}) {
  const [result, setResult] = useState<AiApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const aiEnabled = useAiEnabled("helpers", AI_HELPERS_ENABLED);

  useEffect(() => () => controller.current?.abort(), []);

  if (!aiEnabled) return null;

  const run = async () => {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    setError(false);
    setResult(null);
    try {
      const response = await requestAi(
        {
          feature: "word_help",
          ageId,
          bookSlug,
          chapter,
          verse,
          word,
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

  return (
    <div className="ai-word-help">
      <button className="text-button ai-word-button" type="button" onClick={run} disabled={loading}>
        <Sparkles size={14} /> Explain in this verse
      </button>
      {loading && <AiLoading label="Connecting the word to this verse…" />}
      {error && (
        <p className="ai-inline-error" role="alert">
          The word helper did not connect. The definition above still helps.
          <button className="text-button" type="button" onClick={run}>Try again</button>
        </p>
      )}
      {result && <AiResponseView response={result} onRetry={run} />}
    </div>
  );
}
