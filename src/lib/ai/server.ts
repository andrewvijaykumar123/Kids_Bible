import { createHash } from "node:crypto";
import {
  aiWorkerResponseSchema,
  type AiApiResponse,
  type AiCuratedFallback,
  type AiFallbackReason,
  type AiWorkerContext,
  type AiWorkerResponse,
} from "@/lib/ai/contracts";

interface AiEnvironment {
  enabled: boolean;
  helpersEnabled: boolean;
  companionEnabled: boolean;
  workerUrl: string;
  serviceToken: string;
}

export function getAiEnvironment(): AiEnvironment {
  return {
    enabled: process.env.AI_ENABLED === "true",
    helpersEnabled:
      process.env.AI_ENABLED === "true" && process.env.AI_HELPERS_ENABLED !== "false",
    companionEnabled:
      process.env.AI_ENABLED === "true" && process.env.AI_COMPANION_ENABLED === "true",
    workerUrl: process.env.CLOUDFLARE_AI_WORKER_URL?.replace(/\/$/u, "") ?? "",
    serviceToken: process.env.AI_SERVICE_TOKEN ?? "",
  };
}

export function aiConfigured(): boolean {
  const env = getAiEnvironment();
  return env.enabled && Boolean(env.workerUrl) && Boolean(env.serviceToken);
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
  const salt = process.env.AI_RATE_SALT ?? process.env.AI_SERVICE_TOKEN ?? "kids-bible";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 40);
}

export async function callAiWorker(
  request: Request,
  context: AiWorkerContext,
): Promise<AiWorkerResponse | null> {
  const env = getAiEnvironment();
  if (!env.enabled || !env.workerUrl || !env.serviceToken) return null;

  try {
    const response = await fetch(`${env.workerUrl}/v1/assist`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.serviceToken}`,
        "x-client-key": clientKey(request),
      },
      body: JSON.stringify(context),
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) return null;
    const parsed = aiWorkerResponseSchema.safeParse(await response.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function toApiFallback(
  worker: AiWorkerResponse | null,
  curated: AiCuratedFallback,
  message = "AI study help is unavailable right now. Here is a guided reflection instead.",
  reason: AiFallbackReason = "unavailable",
): AiApiResponse {
  if (worker?.kind === "fallback") {
    return {
      kind: "fallback",
      reason: worker.reason,
      message: worker.message,
      ...(worker.safety ? { safety: worker.safety } : {}),
      curated,
    };
  }
  return { kind: "fallback", reason, message, curated };
}
