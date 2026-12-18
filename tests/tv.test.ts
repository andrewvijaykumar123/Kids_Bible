import { describe, expect, it } from "vitest";
import { detectTv, TV_USER_AGENT } from "../src/lib/tier";
import { isBackKey, scoreCandidate, type Box } from "../src/lib/spatial-nav";

describe("TV detection", () => {
  it("recognises smart-TV browsers even on small viewports", () => {
    for (const ua of [
      "Mozilla/5.0 (SMART-TV; Linux; Tizen 6.5) AppleWebKit/537.36 Chrome/94 TV Safari/537.36",
      "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/79 Safari/537.36 WebAppManager",
      "Mozilla/5.0 (Linux; Android 11; BRAVIA 4K) AppleWebKit/537.36",
      "Mozilla/5.0 (Linux; Android 9; AFTMM Build/PS7233) AppleWebKit/537.36",
      "Mozilla/5.0 (X11; Linux armv7l) CrKey/1.56.500000",
    ]) expect(detectTv(ua, false), ua).toBe(true);
  });

  it("does not mistake phones, tablets or desktops for TVs", () => {
    for (const ua of [
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
      "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36",
      "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15",
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36",
    ]) {
      expect(TV_USER_AGENT.test(ua), ua).toBe(false);
      expect(detectTv(ua, false), ua).toBe(false);
    }
    expect(detectTv("Mozilla/5.0 Chrome", true)).toBe(true);
  });
});

describe("remote control navigation", () => {
  const box = (left: number, top: number, width = 100, height = 50): Box => ({ left, top, width, height });

  it("only considers candidates in the direction of travel", () => {
    const origin = box(500, 500);
    expect(scoreCandidate(origin, box(700, 500), "ArrowRight")).not.toBeNull();
    expect(scoreCandidate(origin, box(300, 500), "ArrowRight")).toBeNull();
    expect(scoreCandidate(origin, box(500, 300), "ArrowUp")).not.toBeNull();
    expect(scoreCandidate(origin, box(500, 700), "ArrowUp")).toBeNull();
  });

  it("prefers the aligned neighbour over a closer but off-axis one", () => {
    const origin = box(500, 500);
    const aligned = scoreCandidate(origin, box(800, 500), "ArrowRight")!;
    const offAxis = scoreCandidate(origin, box(650, 640), "ArrowRight")!;
    expect(aligned).toBeLessThan(offAxis);
  });

  it("recognises the Back key on common remotes", () => {
    expect(isBackKey({ key: "GoBack" })).toBe(true);
    expect(isBackKey({ key: "XF86Back" })).toBe(true);
    expect(isBackKey({ key: "Unidentified", keyCode: 10009 })).toBe(true);
    expect(isBackKey({ key: "Unidentified", keyCode: 461 })).toBe(true);
    expect(isBackKey({ key: "a" })).toBe(false);
  });
});
