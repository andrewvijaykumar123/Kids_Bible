import { NextResponse } from "next/server";
import { isAgeId } from "@/content/ages";
import { buildDailyPlan } from "@/lib/daily";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const age = searchParams.get("age");
  if (!isAgeId(age)) {
    return NextResponse.json({ error: "A valid age band is required." }, { status: 400 });
  }

  const completed = (searchParams.get("completed") ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, 100);

  const plan = buildDailyPlan(age, completed);
  return NextResponse.json(plan, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
