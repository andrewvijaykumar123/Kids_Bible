"use client";

import { BookOpenText, ShieldAlert, Sparkles } from "lucide-react";
import type { AiApiResponse } from "@/lib/ai/contracts";

export function AiResponseView({
  response,
  onRetry,
}: {
  response: AiApiResponse;
  onRetry?: () => void;
}) {
  if (response.kind === "fallback") {
    if (response.reason === "safety" && response.safety) {
      return (
        <div className="ai-safety" role="alert">
          <ShieldAlert size={20} />
          <div>
            <strong>Please go to a trusted adult now.</strong>
            <p>{response.safety}</p>
          </div>
        </div>
      );
    }

    return (
      <div className="ai-fallback" role="status">
        <p>{response.message}</p>
        <div className="ai-fallback-reflection">
          <span className="ai-kicker">Guided reflection</span>
          <p>{response.curated.summary}</p>
          <strong>{response.curated.question}</strong>
          <p>{response.curated.action}</p>
        </div>
        {onRetry && (
          <button className="button button-soft ai-retry" type="button" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    );
  }

  const { data, meta } = response;
  return (
    <div className="ai-answer" aria-live="polite">
      <span className="ai-kicker">
        <Sparkles size={13} /> AI-assisted {meta.cached ? "· saved study help" : ""}
      </span>
      {data.title && <h3>{data.title}</h3>}
      {data.summary && <p className="ai-answer-summary">{data.summary}</p>}
      {data.explanation && <p>{data.explanation}</p>}
      <div className="ai-answer-grid">
        <div>
          <span>Wonder</span>
          <strong>{data.question}</strong>
        </div>
        {data.action && (
          <div>
            <span>Try this</span>
            <p>{data.action}</p>
          </div>
        )}
      </div>
      <div className="ai-citations">
        <BookOpenText size={14} />
        {data.scriptureRefs.map((ref) => (
          <span key={ref}>{ref}</span>
        ))}
      </div>
      <AiDisclosure />
    </div>
  );
}

export function AiLoading({ label = "Preparing a careful reflection…" }: { label?: string }) {
  return (
    <div className="ai-loading" role="status">
      <span className="loading-orbit" />
      <span>{label}</span>
    </div>
  );
}

export function AiDisclosure() {
  return (
    <p className="ai-disclosure">
      AI can make mistakes. The Bible text and a trusted adult come first. This is not
      therapy, emergency help, or a new message from God.
    </p>
  );
}
