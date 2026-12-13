import { describe, expect, it } from "vitest";
import { GET as aiStatus } from "@/app/api/ai/status/route";
import { GET as health } from "@/app/api/health/route";

describe("API contracts", () => {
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
