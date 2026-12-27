import { describe, expect, it } from "vitest";
import { THEME_BOOT_SCRIPT } from "../src/lib/theme";
import { detectTv, TV_USER_AGENT } from "../src/lib/tier";
import { fieldKeepsArrow, isBackKey, scoreCandidate, type Box } from "../src/lib/spatial-nav";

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

describe("first paint", () => {
  const boot = (userAgent: string, maxTouchPoints: number, matches: boolean) => {
    const root = { dataset: {} as Record<string, string>, style: {} };
    new Function("document", "navigator", "matchMedia", "localStorage", THEME_BOOT_SCRIPT)(
      { documentElement: root }, { userAgent, maxTouchPoints }, () => ({ matches }), { getItem: () => null },
    );
    return root.dataset;
  };
  it("sizes a TV at once but leaves a large tablet alone", () => {
    expect(boot("Mozilla/5.0 (Web0S; Linux/SmartTV) Chrome/87", 0, false).tv).toBe("true");
    expect(boot("Mozilla/5.0 Chrome/120", 0, true).tv).toBe("true");
    expect(boot("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15", 5, true).tv).toBeUndefined();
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

  it("never traps the remote inside a field", () => {
    const leaves = (field: Parameters<typeof fieldKeepsArrow>[0]) =>
      ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].filter((dir) => !fieldKeepsArrow(field, dir));
    expect(leaves({ tagName: "SELECT" })).toHaveLength(4);
    expect(fieldKeepsArrow({ tagName: "SELECT" }, "ArrowDown", true)).toBe(true);
    expect(fieldKeepsArrow({ tagName: "SELECT" }, "ArrowLeft", true)).toBe(false);
    expect(leaves({ tagName: "INPUT", type: "search", value: "noah" })).toEqual(["ArrowUp", "ArrowDown"]);
    expect(leaves({ tagName: "INPUT", type: "text", value: "" })).toHaveLength(4);
    expect(leaves({ tagName: "INPUT", type: "checkbox" })).toHaveLength(4);
    expect(leaves({ tagName: "INPUT", type: "time", value: "18:30" })).toEqual(["ArrowUp", "ArrowDown"]);
    expect(leaves({ tagName: "TEXTAREA", value: "", selectionStart: 0, selectionEnd: 0 })).toHaveLength(4);
    expect(leaves({ tagName: "TEXTAREA", value: "Dear God", selectionStart: 3, selectionEnd: 3 })).toEqual([]);
    expect(leaves({ tagName: "TEXTAREA", value: "Dear God", selectionStart: 8, selectionEnd: 8 })).toEqual(["ArrowDown", "ArrowRight"]);
  });

  it("recognises the Back key on common remotes", () => {
    expect(isBackKey({ key: "GoBack" })).toBe(true);
    expect(isBackKey({ key: "XF86Back" })).toBe(true);
    expect(isBackKey({ key: "Unidentified", keyCode: 10009 })).toBe(true);
    expect(isBackKey({ key: "Unidentified", keyCode: 461 })).toBe(true);
    expect(isBackKey({ key: "a" })).toBe(false);
  });
});
