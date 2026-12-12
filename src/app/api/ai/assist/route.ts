import { NextResponse } from "next/server";
import { buildAiContext } from "@/lib/ai/context";
import { aiRequestSchema, type AiApiResponse } from "@/lib/ai/contracts";
import {
  aiConfigured,
  callAiWorker,
  getAiEnvironment,
  toApiFallback,
} from "@/lib/ai/server";
import { detectSafetyConcern, getSafetyMessage } from "@/lib/safety";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function noStore(value: AiApiResponse): NextResponse {
  return NextResponse.json(value, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}

export async function POST(request: Request) {
  const env = getAiEnvironment();
  if (!env.enabled || !env.helpersEnabled) {
    return NextResponse.json({ error: "AI study help is not enabled." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = aiRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid AI study request is required." }, { status: 400 });
  }
  if (parsed.data.feature === "companion_followup" && !env.companionEnabled) {
    return NextResponse.json({ error: "AI follow-up is not enabled." }, { status: 403 });
  }

  const built = await buildAiContext(parsed.data);
  if (!built) {
    return NextResponse.json({ error: "That study context is not available." }, { status: 404 });
  }

  if (parsed.data.feature === "companion_followup") {
    const concern = detectSafetyConcern(parsed.data.question);
    if (concern) {
      return noStore({
        kind: "fallback",
        reason: "safety",
        message: "This needs a trusted adult, not an AI response.",
        safety: getSafetyMessage(parsed.data.ageId),
        curated: built.curated,
      });
    }
  }

  if (!aiConfigured()) {
    return noStore(
      toApiFallback(
        null,
        built.curated,
        "AI study help is not connected yet. Here is a guided reflection instead.",
        "unavailable",
      ),
    );
  }

  const worker = await callAiWorker(request, built.context);
  if (worker?.kind === "ai") return noStore(worker);
  return noStore(toApiFallback(worker, built.curated));
}
