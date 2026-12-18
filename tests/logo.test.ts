import { describe, expect, it } from "vitest";
import { COVER, GRADIENTS, SUN, logoRays, logoSvgString } from "../src/lib/logo";

describe("logo", () => {
  it("draws seven rays fanned above the sun, longest in the middle", () => {
    const rays = logoRays();
    expect(rays).toHaveLength(7);
    for (const r of rays) {
      expect(r.y1).toBeLessThanOrEqual(SUN.y);
      expect(Math.hypot(r.x2 - SUN.x, r.y2 - SUN.y)).toBeGreaterThan(Math.hypot(r.x1 - SUN.x, r.y1 - SUN.y));
    }
    const length = (i: number) => Math.hypot(rays[i].x2 - SUN.x, rays[i].y2 - SUN.y);
    expect(length(3)).toBeGreaterThan(length(2));
    expect(length(2)).toBeGreaterThan(length(0));
  });

  it("renders a self-contained svg for icons that never depends on the page theme", () => {
    const svg = logoSvgString();
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg).not.toContain("currentColor");
    expect(svg).toContain(COVER);
    expect(svg).toContain(GRADIENTS.sun.stops[1].color);
    expect(logoSvgString({ rounded: false })).toContain('rx="0"');
    expect(logoSvgString({ glyphScale: 0.74 })).toContain("scale(0.74)");
  });
});