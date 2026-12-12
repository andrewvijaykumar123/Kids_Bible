import { NextResponse } from "next/server";
import { getAiEnvironment } from "@/lib/ai/server";

export const dynamic = "force-dynamic";

export function GET() {
  const env = getAiEnvironment();
  return NextResponse.json(
    {
      enabled: env.enabled,
      helpers: env.helpersEnabled,
      companion: env.companionEnabled,
      configured: Boolean(env.workerUrl && env.serviceToken),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
