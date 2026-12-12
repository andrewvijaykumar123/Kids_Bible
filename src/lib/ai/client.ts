import type { AiApiResponse, AiRequest } from "@/lib/ai/contracts";

const AI_TIMEOUT_MS = 30_000;

export async function requestAi(
  payload: AiRequest,
  signal?: AbortSignal,
): Promise<AiApiResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort(new DOMException("The AI request timed out.", "TimeoutError"));
  }, AI_TIMEOUT_MS);
  const forwardAbort = () => controller.abort(signal?.reason);
  if (signal) {
    if (signal.aborted) forwardAbort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }

  try {
    const response = await fetch("/api/ai/assist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`AI request failed (${response.status}).`);
    }
    return (await response.json()) as AiApiResponse;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", forwardAbort);
  }
}
