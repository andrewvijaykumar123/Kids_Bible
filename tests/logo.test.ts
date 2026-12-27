import { describe, expect, it } from "vitest";
import { COVER_LEFT, COVER_RIGHT, GRADIENTS, PAGE_LEFT, PAGE_RIGHT, STAR, logoSvgString } from "../src/lib/logo";

describe("logo", () => {
  it("mirrors the two halves of the Book around the spine", () => {
    const xs = (d: string) => [...d.matchAll(/[MLC ]?(-?[\d.]+) (-?[\d.]+)/gu)].map((m) => Number(m[1]));
    for (const [left, right] of [[PAGE_LEFT, PAGE_RIGHT], [COVER_LEFT, COVER_RIGHT]]) {
      const mirrored = xs(left).map((x) => Math.round((64 - x) * 100) / 100);
      expect(xs(right)).toEqual(mirrored);
      expect(Math.max(...xs(left))).toBeLessThan(Math.min(...xs(right)));
    }
  });

  it("renders a self-contained svg for icons that never depends on the page theme", () => {
    const svg = logoSvgString();
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).not.toContain("currentColor");
    expect(svg).toContain(STAR);
    expect(svg).toContain(GRADIENTS.star.stops[1].color);
    expect(logoSvgString({ rounded: false })).toContain('rx="0"');
    expect(logoSvgString({ glyphScale: 0.74 })).toContain("scale(0.74)");
  });
});