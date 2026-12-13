import type { AiApiResponse, AiRequest } from "@/lib/ai/contracts";

const AI_TIMEOUT_MS = 30_000;
const PUBLIC_CACHE_LIMIT = 32;
const PUBLIC_FEATURES = new Set<AiRequest["feature"]>([
  "passage_help",
  "word_help",
  "story_help",
]);

const responseCache = new Map<string, AiApiResponse>();
const pendingRequests = new Map<string, Promise<AiApiResponse>>();

function requestKey(payload: AiRequest): string {
  return JSON.stringify(
    Object.fromEntries(Object.entries(payload).sort(([left], [right]) => left.localeCompare(right))),
  );
}

function abortError(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException("The request was cancelled.", "AbortError");
}

async function fetchAi(payload: AiRequest): Promise<AiApiResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort(new DOMException("The AI request timed out.", "TimeoutError"));
  }, AI_TIMEOUT_MS);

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
  }
}

function remember(key: string, response: AiApiResponse): void {
  if (response.kind !== "ai") return;
  responseCache.delete(key);
  responseCache.set(key, response);
  while (responseCache.size > PUBLIC_CACHE_LIMIT) {
    const oldest = responseCache.keys().next().value;
    if (typeof oldest === "string") responseCache.delete(oldest);
  }
}

export async function requestAi(
  payload: AiRequest,
  signal?: AbortSignal,
): Promise<AiApiResponse> {
  if (signal?.aborted) throw abortError(signal);

  const cacheable = PUBLIC_FEATURES.has(payload.feature);
  const key = requestKey(payload);

  if (cacheable) {
    const cached = responseCache.get(key);
    if (cached) return cached;
  }

  let shared = cacheable ? pendingRequests.get(key) : undefined;
  if (!shared) {
    shared = fetchAi(payload)
      .then((response) => {
        if (cacheable) remember(key, response);
        return response;
      })
      .finally(() => {
        if (cacheable) pendingRequests.delete(key);
      });
    if (cacheable) pendingRequests.set(key, shared);
  }

  if (!signal) return shared;

  return new Promise<AiApiResponse>((resolve, reject) => {
    let settled = false;
    const abort = () => {
      if (settled) return;
      settled = true;
      reject(abortError(signal));
    };
    signal.addEventListener("abort", abort, { once: true });
    shared.then(
      (response) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener("abort", abort);
        resolve(response);
      },
      (reason) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener("abort", abort);
        reject(reason);
      },
    );
  });
}

