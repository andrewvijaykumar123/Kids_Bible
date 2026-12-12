import { NextResponse } from "next/server";
import { z } from "zod";
import { buildCompanionReply } from "@/lib/companion";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestSchema = z.object({
  topicId: z.string().min(1).max(40),
  ageId: z.enum(["3-5", "6-8", "9-12", "13-15", "16-18"]),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "A valid topic and age band are required." }, { status: 400 });
  }

  const reply = buildCompanionReply(parsed.data.topicId, parsed.data.ageId);
  if (!reply) {
    return NextResponse.json({ error: "That topic is not available." }, { status: 404 });
  }

  return NextResponse.json(reply, {
    headers: { "Cache-Control": "private, no-store, max-age=0" },
  });
}
