"use client";

import { MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoading, AiResponseView } from "@/components/ai/ai-response";
import { useAiEnabled } from "@/components/ai/use-ai-enabled";
import type { AgeId } from "@/content/types";
import { requestAi } from "@/lib/ai/client";
import type { AiApiResponse } from "@/lib/ai/contracts";
import { AI_COMPANION_ENABLED } from "@/lib/ai/flags";

export function AiCompanionFollowUp({
  topicId,
  ageId,
}: {
  topicId: string;
  ageId: AgeId;
}) {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AiApiResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const aiEnabled = useAiEnabled("companion", AI_COMPANION_ENABLED);

  useEffect(() => () => controller.current?.abort(), []);

  if (!aiEnabled || ageId !== "16-18") return null;

  const submit = async () => {
    const trimmed = question.trim();
    if (trimmed.length < 2) return;
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setLoading(true);
    setError(false);
    setResult(null);
    try {
      const response = await requestAi(
        {
          feature: "companion_followup",
          ageId,
          topicId,
          question: trimmed,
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
    <details className="ai-companion">
      <summary>
        <span><MessageCircleHeart size={17} /> Ask one careful follow-up</span>
        <span className="ai-badge"><Sparkles size={12} /> AI</span>
      </summary>
      <div className="ai-companion-body">
        <p>
          Ask about this feeling or next step. Do not include your name, address, school,
          or private details. A real trusted adult is always better for anything serious.
        </p>
        <label>
          <span className="sr-only">Your follow-up question</span>
          <textarea
            value={question}
            maxLength={240}
            rows={3}
            placeholder="What would you like to understand better?"
            onChange={(event) => setQuestion(event.target.value)}
          />
        </label>
        <div className="ai-companion-actions">
          <span>{question.length}/240</span>
          <button
            className="button button-primary"
            type="button"
            onClick={submit}
            disabled={loading || question.trim().length < 2 || result !== null}
          >
            {loading ? "Listening…" : "Ask"}
          </button>
        </div>
        <p className="ai-companion-safety">
          <ShieldCheck size={14} /> This is a one-question reflection, not a live chat. Crisis
          language stops AI immediately and points you to a trusted adult.
        </p>
        {loading && <AiLoading label="Thinking carefully with you…" />}
        {error && (
          <p className="ai-inline-error" role="alert">
            The follow-up did not connect. The guided response above still stands.
            <button className="text-button" type="button" onClick={submit}>Try again</button>
          </p>
        )}
        {result && <AiResponseView response={result} />}
      </div>
    </details>
  );
}
