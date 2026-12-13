import {
  AI_FEATURES,
  actualNeurons,
  buildMessages,
  detectSafetyConcern,
  estimateNeurons,
  estimateTokensFromMessages,
  maxTokensFor,
  outputSchemaFor,
  parseAiPayload,
  safetyMessage,
  type AiContext,
  type AiFailure,
  type AiPayload,
  type AiSuccess,
} from "./core";
import { QuotaDO } from "./quota";

export { QuotaDO };

interface Env {
  AI: Ai;
  AI_CACHE: KVNamespace;
  AI_QUOTA: DurableObjectNamespace;
  AI_SERVICE_TOKEN?: string;
  AI_MODEL_DEFAULT?: string;
  AI_MODEL_GUARD?: string;
  AI_GATEWAY_ID?: string;
  AI_PROMPT_VERSION?: string;
  AI_DAILY_NEURON_BUDGET?: string;
  AI_BUDGET_STOP_PERCENT?: string;
  AI_PER_CLIENT_DAILY?: string;
}

const DEFAULT_MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct";
const DEFAULT_GUARD = "@cf/meta/llama-guard-3-8b";
const PUBLIC_FEATURES = new Set(["passage_help", "word_help", "story_help"]);

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function safeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

function fallback(reason: AiFailure["reason"], message: string, safety?: string): AiFailure {
  return { kind: "fallback", reason, message, ...(safety ? { safety } : {}) };
}

function validateContext(value: unknown): AiContext | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const feature = item.feature;
  if (typeof feature !== "string" || !AI_FEATURES.includes(feature as (typeof AI_FEATURES)[number])) {
    return null;
  }
  if (!["3-5", "6-8", "9-12", "13-15", "16-18"].includes(String(item.ageId))) return null;
  if (!["little", "young", "older"].includes(String(item.readingTier))) return null;
  const text = (key: string, max: number, required = true): string | null => {
    const candidate = item[key];
    if (candidate === undefined && !required) return "";
    if (typeof candidate !== "string" || candidate.trim().length === 0) return null;
    const trimmed = candidate.replace(/\s+/g, " ").trim();
    return trimmed.length <= max ? trimmed : null;
  };

  const title = text("title", 140);
  const reference = text("reference", 100);
  const excerpt = text("excerpt", 6000);
  const context = text("context", 2500, false);
  const question = text("question", 300, false);
  const glossaryTerm = text("glossaryTerm", 80, false);
  const glossaryDefinition = text("glossaryDefinition", 400, false);
  const focus = text("focus", 160, false);

  if (
    title === null ||
    reference === null ||
    excerpt === null ||
    context === null ||
    question === null ||
    glossaryTerm === null ||
    glossaryDefinition === null ||
    focus === null
  ) {
    return null;
  }

  if (feature === "companion_followup" && question.length < 2) return null;

  const allowedRefs = Array.isArray(item.allowedRefs)
    ? item.allowedRefs
        .filter((ref): ref is string => typeof ref === "string")
        .map((ref) => ref.replace(/\s+/g, " ").trim())
        .filter((ref) => ref.length > 0 && ref.length <= 100)
        .slice(0, 8)
    : [];
  if (allowedRefs.length === 0) return null;

  return {
    feature: feature as AiContext["feature"],
    ageId: item.ageId as AiContext["ageId"],
    readingTier: item.readingTier as AiContext["readingTier"],
    title,
    reference,
    excerpt,
    context,
    allowedRefs,
    ...(focus ? { focus } : {}),
    ...(question ? { question } : {}),
    ...(glossaryTerm ? { glossaryTerm } : {}),
    ...(glossaryDefinition ? { glossaryDefinition } : {}),
  };
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function reserveBudget(
  env: Env,
  clientKey: string,
  estimatedNeurons: number,
  feature: string,
): Promise<{ allowed: boolean; reason?: string; used?: number; ceiling?: number }> {
  try {
    const id = env.AI_QUOTA.idFromName("global");
    const stub = env.AI_QUOTA.get(id);
    const response = await stub.fetch("https://quota/reserve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientKey, estimatedNeurons, feature }),
    });
    if (!response.ok) return { allowed: false, reason: "quota-unavailable" };
    return (await response.json()) as { allowed: boolean; reason?: string };
  } catch {
    return { allowed: false, reason: "quota-unavailable" };
  }
}

async function recordBudget(
  env: Env,
  estimatedNeurons: number,
  actual: number,
  feature: string,
): Promise<void> {
  try {
    const id = env.AI_QUOTA.idFromName("global");
    const stub = env.AI_QUOTA.get(id);
    await stub.fetch("https://quota/record", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estimatedNeurons, actualNeurons: actual, feature }),
    });
  } catch {
    // The estimate was already reserved; a failed correction never permits more.
  }
}

async function recordCacheHit(env: Env, feature: string): Promise<void> {
  try {
    const id = env.AI_QUOTA.idFromName("global");
    const stub = env.AI_QUOTA.get(id);
    await stub.fetch("https://quota/metric", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cached: true, feature }),
    });
  } catch {
    // Cache reporting must never block a valid answer.
  }
}

async function recordFailure(env: Env, failure: string): Promise<void> {
  try {
    const id = env.AI_QUOTA.idFromName("global");
    const stub = env.AI_QUOTA.get(id);
    await stub.fetch("https://quota/failure", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ failure }),
    });
  } catch {
    // Failure reporting must never replace the user-facing fallback.
  }
}

async function runGuard(env: Env, text: string): Promise<{ safe: boolean; neurons: number }> {
  const model = env.AI_MODEL_GUARD || DEFAULT_GUARD;
  try {
    const response = (await (env.AI.run as unknown as (
      model: string,
      inputs: unknown,
      options?: unknown,
    ) => Promise<unknown>)(model, {
      messages: [{ role: "user", content: text }],
      max_tokens: 20,
      temperature: 0,
    })) as { response?: unknown; usage?: Record<string, number> };
    const verdict = String(response.response ?? "").toLowerCase();
    return { safe: !verdict.includes("unsafe"), neurons: actualNeurons(model, response.usage, 30) };
  } catch {
    return { safe: false, neurons: 0 };
  }
}

function gatewayOptions(env: Env): unknown {
  if (!env.AI_GATEWAY_ID) return undefined;
  return { gateway: { id: env.AI_GATEWAY_ID, skipCache: true } };
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json({ service: "kids-bible-ai", status: "ok", version: env.AI_PROMPT_VERSION || "1" });
    }
    if (url.pathname === "/v1/usage" && request.method === "GET") {
      if (
        !env.AI_SERVICE_TOKEN ||
        !safeEqual(request.headers.get("authorization") ?? "", `Bearer ${env.AI_SERVICE_TOKEN}`)
      ) {
        return json({ error: "Unauthorized" }, 401);
      }
      try {
        const id = env.AI_QUOTA.idFromName("global");
        const response = await env.AI_QUOTA.get(id).fetch("https://quota/usage");
        return new Response(await response.text(), {
          status: response.status,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      } catch {
        return json({ error: "Usage unavailable" }, 503);
      }
    }
    if (url.pathname !== "/v1/assist") return json({ error: "Not found" }, 404);
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);
    if (
      !env.AI_SERVICE_TOKEN ||
      !safeEqual(request.headers.get("authorization") ?? "", `Bearer ${env.AI_SERVICE_TOKEN}`)
    ) {
      return json({ error: "Unauthorized" }, 401);
    }

    const length = Number(request.headers.get("content-length") ?? "0");
    if (length > 16000) return json({ error: "Request too large" }, 413);

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400);
    }
    const context = validateContext(raw);
    if (!context) return json({ error: "Invalid AI context" }, 400);

    if (context.question) {
      const concern = detectSafetyConcern(context.question);
      if (concern) {
        return json(
          fallback("safety", "A trusted adult can help with this.", safetyMessage(context.ageId)),
        );
      }
    }

    const model = env.AI_MODEL_DEFAULT || DEFAULT_MODEL;
    const promptVersion = env.AI_PROMPT_VERSION || "1";
    const clientKey =
      (request.headers.get("x-client-key") || "unknown")
        .toLowerCase()
        .replace(/[^a-f0-9]/g, "")
        .slice(0, 64) || "unknown";
    const messages = buildMessages(context);
    const maxTokens = maxTokensFor(context.feature);
    const inputTokens = estimateTokensFromMessages(messages);
    const mainEstimate = estimateNeurons(model, inputTokens, maxTokens);
    const guardEstimate = context.feature === "companion_followup" ? 30 : 0;
    const estimate = mainEstimate + guardEstimate;

    const cacheKey = await sha256(
      JSON.stringify({
        v: promptVersion,
        model,
        feature: context.feature,
        ageId: context.ageId,
        readingTier: context.readingTier,
        reference: context.reference,
        focus: context.focus ?? "",
        question: context.question ?? "",
        glossaryTerm: context.glossaryTerm ?? "",
        excerpt: context.excerpt,
        context: context.context,
        allowedRefs: context.allowedRefs,
      }),
    );

    if (PUBLIC_FEATURES.has(context.feature)) {
      const cached = (await env.AI_CACHE.get(`ai:${cacheKey}`, "json").catch(() => null)) as
        | { data: AiPayload; model: string; promptVersion: string }
        | null;
      if (cached) {
        const data = parseAiPayload(cached.data, context.allowedRefs, context.feature);
        if (data) {
          const success: AiSuccess = {
            kind: "ai",
            data,
            meta: { cached: true, model: cached.model, promptVersion: cached.promptVersion },
          };
          ctx.waitUntil(recordCacheHit(env, context.feature));
          return json(success);
        }
        await env.AI_CACHE.delete(`ai:${cacheKey}`).catch(() => {});
      }
    }

    const reservation = await reserveBudget(env, clientKey, estimate, context.feature);
    if (!reservation.allowed) {
      return json(
        fallback(
          "quota",
          reservation.reason === "client-limit"
            ? "You have used today's AI study helps. The guided Bible notes are still here."
            : "AI study helps are resting for today. The guided Bible notes are still here.",
        ),
      );
    }

    let result: { response?: unknown; usage?: Record<string, number> };
    try {
      result = (await (env.AI.run as unknown as (
        model: string,
        inputs: unknown,
        options?: unknown,
      ) => Promise<unknown>)(model, {
        messages,
        max_tokens: maxTokens,
        temperature: 0.15,
        top_p: 0.85,
        guided_json: outputSchemaFor(context.feature),
      }, gatewayOptions(env))) as { response?: unknown; usage?: Record<string, number> };
    } catch {
      await recordBudget(env, estimate, 0, context.feature);
      ctx.waitUntil(recordFailure(env, "unavailable"));
      return json(
        fallback("unavailable", "AI study help is unavailable right now. The chapter notes still work."),
      );
    }

    const payload = parseAiPayload(result.response, context.allowedRefs, context.feature);
    if (!payload) {
      await recordBudget(env, estimate, actualNeurons(model, result.usage, mainEstimate), context.feature);
      ctx.waitUntil(recordFailure(env, "invalid-output"));
      return json(
        fallback(
          "invalid-output",
          "AI study help could not produce a careful answer. The chapter notes still work.",
        ),
      );
    }

    let guardNeurons = 0;
    if (context.feature === "companion_followup") {
      const guard = await runGuard(env, JSON.stringify(payload));
      guardNeurons = guard.neurons;
      if (!guard.safe) {
        await recordBudget(
          env,
          estimate,
          actualNeurons(model, result.usage, mainEstimate) + guardNeurons,
          context.feature,
        );
        ctx.waitUntil(recordFailure(env, "guard"));
        return json(
          fallback("guard", "That answer needs a trusted adult. The guided response above is still here."),
        );
      }
    }

    const actual = actualNeurons(model, result.usage, mainEstimate) + guardNeurons;
    await recordBudget(env, estimate, actual, context.feature);

    if (PUBLIC_FEATURES.has(context.feature)) {
      ctx.waitUntil(
        env.AI_CACHE.put(
          `ai:${cacheKey}`,
          JSON.stringify({ data: payload, model, promptVersion }),
          { expirationTtl: 60 * 60 * 24 * 30 },
        ).catch(() => {}),
      );
    }

    const success: AiSuccess = {
      kind: "ai",
      data: payload,
      meta: { cached: false, model, promptVersion },
    };
    return json(success);
  },

  async scheduled(_event: ScheduledController, env: Env): Promise<void> {
    try {
      const id = env.AI_QUOTA.idFromName("global");
      const response = await env.AI_QUOTA.get(id).fetch("https://quota/usage");
      if (!response.ok) return;
      const usage = (await response.json()) as {
        used: number;
        ceiling: number;
        percentUsed: number;
        activeClients: number;
        denials?: Record<string, number>;
        failures?: Record<string, number>;
      };
      if (usage.percentUsed < 70) return;
      const payload = {
        event: "ai-quota-threshold",
        used: usage.used,
        ceiling: usage.ceiling,
        percentUsed: usage.percentUsed,
        activeClients: usage.activeClients,
        denials: usage.denials ?? {},
        failures: usage.failures ?? {},
      };
      if (usage.percentUsed >= 85) console.error(JSON.stringify(payload));
      else console.warn(JSON.stringify(payload));
    } catch {
      // Scheduled telemetry must not affect normal inference.
    }
  },
} satisfies ExportedHandler<Env>;


