import { NextResponse } from "next/server";
import { isAgeId } from "@/content/ages";
import { buildDailyPlan } from "@/lib/daily";
import { parseDayKey } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const age = searchParams.get("age");
  if (!isAgeId(age)) {
    return NextResponse.json({ error: "A valid age band is required." }, { status: 400 });
  }

  const dateValue = searchParams.get("date");
  const parsedDate = dateValue ? parseDayKey(dateValue) : null;
  if (dateValue && !parsedDate) {
    return NextResponse.json({ error: "A valid local date is required." }, { status: 400 });
  }

  const plan = buildDailyPlan(age, [], parsedDate ?? new Date());
  return NextResponse.json(plan, {
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
