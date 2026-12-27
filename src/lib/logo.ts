/**
 * Kids Bible mark: a star of light, shaped like a cross, rising from an open Book at dawn.
 * One source of geometry for the animated React component, the favicon and the app icons.
 * Keep this file free of path aliases and enums so scripts can import it directly.
 */

export const STAR_CENTRE = { x: 32, y: 21.5 } as const;
export const STAR = "M32 6C32.9 16.4 35.6 20 46 21.5C35.6 23 33.1 27.4 32 38.5C30.9 27.4 28.4 23 18 21.5C28.4 20 31.1 16.4 32 6Z";
export const RING = 10.5;

/** The leaves stop short of the middle, so the gap itself draws the spine. */
export const PAGE_LEFT = "M31 50.6C25.4 46.3 17.6 44.7 10.2 45.4C8.9 45.5 8 44.7 8 43.5V34.6C8 33.5 8.8 32.7 9.9 32.6C18 32 26.2 34.2 31 39.6Z";
export const PAGE_RIGHT = "M33 50.6C38.6 46.3 46.4 44.7 53.8 45.4C55.1 45.5 56 44.7 56 43.5V34.6C56 33.5 55.2 32.7 54.1 32.6C46 32 37.8 34.2 33 39.6Z";
export const COVER_LEFT = "M31 56.4C25.4 52.1 17.6 50.5 10.2 51.2C8.9 51.3 8 50.5 8 49.3V47.6C16.4 46.9 25 48.6 31 53.3Z";
export const COVER_RIGHT = "M33 56.4C38.6 52.1 46.4 50.5 53.8 51.2C55.1 51.3 56 50.5 56 49.3V47.6C47.6 46.9 39 48.6 33 53.3Z";

/** Small lights that drift up out of the Book. */
export const MOTES = [
  { x: 16, y: 27, r: 1.1 },
  { x: 49, y: 28.5, r: 1.3 },
  { x: 44.5, y: 11.5, r: 0.9 },
] as const;

export interface Stop {
  offset: string;
  color: string;
  opacity?: number;
}

export const GRADIENTS = {
  tile: { x1: 0.2, y1: 0, x2: 0.7, y2: 1, stops: [
    { offset: "0%", color: "#14245c" },
    { offset: "55%", color: "#3b4394" },
    { offset: "100%", color: "#b04a78" },
  ] as Stop[] },
  star: { x1: 0, y1: 0, x2: 0, y2: 1, stops: [
    { offset: "0%", color: "#ffffff" },
    { offset: "60%", color: "#fff0bd" },
    { offset: "100%", color: "#ffc857" },
  ] as Stop[] },
  pageLeft: { x1: 0, y1: 0, x2: 1, y2: 0, stops: [
    { offset: "0%", color: "#ffd9a3" },
    { offset: "100%", color: "#fffdf6" },
  ] as Stop[] },
  pageRight: { x1: 1, y1: 0, x2: 0, y2: 0, stops: [
    { offset: "0%", color: "#ffd9a3" },
    { offset: "100%", color: "#fffdf6" },
  ] as Stop[] },
} as const;

/** Dawn behind the Book, and the light around the star. */
export const GLOWS = {
  dawn: { cx: 32, cy: 50, r: 36, stops: [
    { offset: "0%", color: "#ffb347", opacity: 0.95 },
    { offset: "45%", color: "#ff7d5c", opacity: 0.55 },
    { offset: "100%", color: "#ff7d5c", opacity: 0 },
  ] as Stop[] },
  halo: { cx: STAR_CENTRE.x, cy: STAR_CENTRE.y, r: 17, stops: [
    { offset: "0%", color: "#fff3c9", opacity: 0.75 },
    { offset: "100%", color: "#ffd477", opacity: 0 },
  ] as Stop[] },
} as const;

export const COLORS = { cover: "#ff8f66", light: "#fff3cf" } as const;

function stopsMarkup(stops: Stop[]): string {
  return stops
    .map((s) => `<stop offset="${s.offset}" stop-color="${s.color}"${s.opacity === undefined ? "" : ` stop-opacity="${s.opacity}"`}/>`)
    .join("");
}

function linear(id: string, g: { x1: number; y1: number; x2: number; y2: number; stops: Stop[] }): string {
  return `<linearGradient id="${id}" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}">${stopsMarkup(g.stops)}</linearGradient>`;
}

function radial(id: string, g: { cx: number; cy: number; r: number; stops: Stop[] }): string {
  return `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${g.cx}" cy="${g.cy}" r="${g.r}">${stopsMarkup(g.stops)}</radialGradient>`;
}

/** A complete, static (non-animated) logo as an SVG string, used for the favicon and app icons. */
export function logoSvgString(options: { rounded?: boolean; glyphScale?: number } = {}): string {
  const radius = options.rounded ?? true ? 18 : 0;
  const scale = options.glyphScale ?? 1;
  const tile = (fill: string) => `<rect width="64" height="64" rx="${radius}" fill="url(#${fill})"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    ${linear("k-tile", GRADIENTS.tile)}${linear("k-star", GRADIENTS.star)}${linear("k-pl", GRADIENTS.pageLeft)}${linear("k-pr", GRADIENTS.pageRight)}
    ${radial("k-dawn", GLOWS.dawn)}${radial("k-halo", GLOWS.halo)}
  </defs>
  ${tile("k-tile")}
  ${tile("k-dawn")}
  <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
    <circle cx="${STAR_CENTRE.x}" cy="${STAR_CENTRE.y}" r="17" fill="url(#k-halo)"/>
    <circle cx="${STAR_CENTRE.x}" cy="${STAR_CENTRE.y}" r="${RING}" fill="none" stroke="${COLORS.light}" stroke-width="1.1" opacity="0.5"/>
    <path d="${COVER_LEFT}${COVER_RIGHT}" fill="${COLORS.cover}"/>
    <path d="${PAGE_LEFT}" fill="url(#k-pl)"/>
    <path d="${PAGE_RIGHT}" fill="url(#k-pr)"/>
    <path d="${STAR}" fill="url(#k-star)"/>
    ${MOTES.map((m) => `<circle cx="${m.x}" cy="${m.y}" r="${m.r}" fill="${COLORS.light}" opacity="0.85"/>`).join("")}
  </g>
</svg>
`;
}
