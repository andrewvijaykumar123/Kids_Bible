"use client";

import { MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiLoading, AiResponseView } from "@/components/ai/ai-response";
import { useAiEnabled } from "@/components/ai/use-ai-enabled";
import type { AgeId } from "@/content/types";
import { requestAi } from "@/lib/ai/client";
import type { AiApiResponse } from "@/lib/ai/contracts";
import { AI_COMPANION_ENABLED } from "@/lib/ai/flags";
import { detectSafetyConcern, getSafetyMessage } from "@/lib/safety";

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
  const [urgent, setUrgent] = useState(false);
  const [open, setOpen] = useState(true);
  const controller = useRef<AbortController | null>(null);
  const aiEnabled = useAiEnabled("companion", AI_COMPANION_ENABLED);

  useEffect(() => () => controller.current?.abort(), []);

  if (!aiEnabled) return null;

  const isLittle = ageId === "3-5" || ageId === "6-8";
  const isYoung = ageId === "9-12";
  let summaryLabel = "Ask one careful follow up";
  let intro =
    "Ask about this feeling or next step. Do not include your name, address, school, or private details. A real trusted adult is always better for anything serious.";
  let placeholder = "What would you like to understand better?";
  let buttonLabel = "Ask";
  let safetyNote =
    "This is a one-question reflection, not a live chat. Crisis language stops AI immediately and points you to a trusted adult.";

  if (isLittle) {
    summaryLabel = "Ask together with a grownup";
    intro =
      "A grownup can type one question about this feeling. Keep names, school, and private details out. If something is serious, go to a trusted adult instead.";
    placeholder = "A grownup can help you ask…";
    buttonLabel = "Ask together";
    safetyNote =
      "A grownup should stay nearby. This is one guided question, not a live chat. Crisis language stops AI and points you to a trusted adult.";
  } else if (isYoung) {
    summaryLabel = "Ask one careful question";
    intro =
      "Ask about this feeling or next step. A grownup should know you are using this. Do not include your name, school, or private details.";
    safetyNote =
      "This is one guided question, not a live chat. A trusted adult is always better for anything serious. Crisis language stops AI immediately and points you to a trusted adult.";
  }

  const submit = async () => {
    const trimmed = question.trim();
    if (trimmed.length < 2) return;
    controller.current?.abort();
    // Checked on the device first, so help appears even offline and the words never leave it.
    const concern = detectSafetyConcern(trimmed) !== null;
    setUrgent(concern);
    if (concern) {
      setLoading(false);
      setError(false);
      setResult(null);
      return;
    }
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
    <details
      className="ai-companion"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary>
        <span><MessageCircleHeart size={17} /> {summaryLabel}</span>
        <span className="ai-badge"><Sparkles size={12} /> AI</span>
      </summary>
      <div className="ai-companion-body">
        <p>{intro}</p>
        <label>
          <span className="sr-only">Your follow-up question</span>
          <textarea
            value={question}
            maxLength={240}
            rows={3}
            placeholder={placeholder}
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
            {loading ? "Listening…" : buttonLabel}
          </button>
        </div>
        <p className="ai-companion-safety">
          <ShieldCheck size={14} /> {safetyNote}
        </p>
        {urgent && <p className="ai-inline-error" role="alert">{getSafetyMessage(ageId)}</p>}
        {loading && <AiLoading label="Thinking carefully with you…" />}
        {error && (
          <p className="ai-inline-error" role="alert">
            The follow up did not connect. The guided response above still stands.
            <button className="text-button" type="button" onClick={submit}>Try again</button>
          </p>
        )}
        {result && <AiResponseView response={result} />}
      </div>
    </details>
  );
}
