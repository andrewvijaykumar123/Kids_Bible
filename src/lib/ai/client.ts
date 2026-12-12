import type { AiApiResponse, AiRequest } from "@/lib/ai/contracts";

export async function requestAi(
  payload: AiRequest,
  signal?: AbortSignal,
): Promise<AiApiResponse> {
  const response = await fetch("/api/ai/assist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) {
    throw new Error(`AI request failed (${response.status}).`);
  }
  return (await response.json()) as AiApiResponse;
}
