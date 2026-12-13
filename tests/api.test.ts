import { describe, expect, it } from "vitest";
import { GET as aiStatus } from "@/app/api/ai/status/route";
import { POST as companion } from "@/app/api/companion/route";
import { GET as health } from "@/app/api/health/route";
import { GET as today } from "@/app/api/today/route";

describe("API contracts", () => {
  it("returns deterministic age-specific plans and validates input", async () => {
    const ok = await today(
      new Request("http://localhost/api/today?age=16-18&date=2028-02-29"),
    );
    expect(ok.status).toBe(200);
    expect(ok.headers.get("cache-control")).toContain("no-store");
    const plan = await ok.json();
    expect(plan.day).toBe(366);
    expect(plan.leapDay).toBe(true);
    expect(plan.story.slug).toBe("this-is-the-day");

    const first = await today(
      new Request("http://localhost/api/today?age=9-12&date=2026-12-13"),
    );
    const second = await today(
      new Request("http://localhost/api/today?age=9-12&date=2026-12-13"),
    );
    expect(await first.json()).toEqual(await second.json());

    expect((await today(new Request("http://localhost/api/today?age=invalid"))).status).toBe(400);
    expect(
      (await today(new Request("http://localhost/api/today?age=9-12&date=2028-02-31"))).status,
    ).toBe(400);
  });

  it("validates companion requests and returns a curated reply", async () => {
    const response = await companion(
      new Request("http://localhost/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topicId: "fear", ageId: "6-8" }),
      }),
    );
    expect(response.status).toBe(200);
    const reply = await response.json();
    expect(reply.topic.id).toBe("fear");
    expect(reply.variant.practice.length).toBeGreaterThan(10);

    expect(
      (
        await companion(
          new Request("http://localhost/api/companion", {
            method: "POST",
            body: "{bad json",
          }),
        )
      ).status,
    ).toBe(400);

    expect(
      (
        await companion(
          new Request("http://localhost/api/companion", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ topicId: "unknown", ageId: "9-12" }),
          }),
        )
      ).status,
    ).toBe(404);
  });

  it("exposes only capability booleans and a health status", async () => {
    const status = await aiStatus();
    expect(status.status).toBe(200);
    expect(status.headers.get("cache-control")).toBe("no-store");
    const body = await status.json();
    expect(Object.keys(body).sort()).toEqual(["companion", "configured", "enabled", "helpers"]);
    for (const value of Object.values(body)) expect(typeof value).toBe("boolean");

    const healthResponse = await health();
    expect(healthResponse.status).toBe(200);
    expect(await healthResponse.json()).toMatchObject({
      status: "ok",
      service: "kids-bible",
    });
  });
});
