/**
 * Kids Bible mark: the sun of dawn rising from an open Book.
 * One source of geometry for the animated React component, the favicon and the app icons.
 * Keep this file free of path aliases and enums so scripts can import it directly.
 */

export const SUN = { x: 32, y: 40, r: 10 } as const;

export const PAGE_LEFT = "M32 46C27 41.8 17 40.6 8 43.6V53.6C17 50.6 27 51.8 32 56.2Z";
export const PAGE_RIGHT = "M32 46C37 41.8 47 40.6 56 43.6V53.6C47 50.6 37 51.8 32 56.2Z";
export const COVER =
  "M32 47.6C26 42.4 16 40.4 6.5 43.6V55.6C16 52.4 27 53.6 32 59C37 53.6 48 52.4 57.5 55.6V43.6C48 40.4 38 42.4 32 47.6Z";
export const SPARKLE_BIG = "M50 11.2L51.5 15.5L55.8 17L51.5 18.5L50 22.8L48.5 18.5L44.2 17L48.5 15.5Z";
export const SPARKLE_SMALL = "M13.5 16.5L14.4 19L16.9 19.9L14.4 20.8L13.5 23.3L12.6 20.8L10.1 19.9L12.6 19Z";
/** Faint lines of text on the pages. */
export const PAGE_LINES_LEFT = ["M12 47.2C17 45.6 23 46 28 48.4", "M12 50.2C17 48.6 23 49 28 51.4"];
export const PAGE_LINES_RIGHT = ["M52 47.2C47 45.6 41 46 36 48.4", "M52 50.2C47 48.6 41 49 36 51.4"];

export interface Ray {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Seven rays fanned across the top half of the sun, longest in the middle. */
export function logoRays(): Ray[] {
  const rays: Ray[] = [];
  for (let k = -3; k <= 3; k += 1) {
    const angle = ((-90 + k * 25) * Math.PI) / 180;
    const inner = SUN.r + 5.2;
    const outer = k === 0 ? 22 : Math.abs(k) === 3 ? 18.6 : 19.8;
    rays.push({
      x1: round(SUN.x + inner * Math.cos(angle)),
      y1: round(SUN.y + inner * Math.sin(angle)),
      x2: round(SUN.x + outer * Math.cos(angle)),
      y2: round(SUN.y + outer * Math.sin(angle)),
    });
  }
  return rays;
}

export interface Stop {
  offset: string;
  color: string;
  opacity?: number;
}

export const GRADIENTS = {
  tile: { x1: 0, y1: 0, x2: 1, y2: 1, stops: [
    { offset: "0%", color: "#34798a" },
    { offset: "50%", color: "#184653" },
    { offset: "100%", color: "#0c2028" },
  ] as Stop[] },
  rim: { x1: 0, y1: 0, x2: 1, y2: 1, stops: [
    { offset: "0%", color: "#ffe8b0", opacity: 0.95 },
    { offset: "100%", color: "#c8923f", opacity: 0.6 },
  ] as Stop[] },
  sun: { x1: 0.2, y1: 0, x2: 0.8, y2: 1, stops: [
    { offset: "0%", color: "#fff3c4" },
    { offset: "100%", color: "#f3b53f" },
  ] as Stop[] },
  pageLeft: { x1: 0, y1: 0, x2: 1, y2: 0, stops: [
    { offset: "0%", color: "#ffe6bd" },
    { offset: "100%", color: "#fffbf0" },
  ] as Stop[] },
  pageRight: { x1: 1, y1: 0, x2: 0, y2: 0, stops: [
    { offset: "0%", color: "#ffe6bd" },
    { offset: "100%", color: "#fffbf0" },
  ] as Stop[] },
} as const;

export const COLORS = { ray: "#ffeab4", cover: "#c8964a", spine: "#cfa862", line: "#d9b77a", sparkle: "#ffeab4" } as const;

function stopsMarkup(stops: Stop[]): string {
  return stops
    .map((s) => `<stop offset="${s.offset}" stop-color="${s.color}"${s.opacity === undefined ? "" : ` stop-opacity="${s.opacity}"`}/>`)
    .join("");
}

function linear(id: string, g: { x1: number; y1: number; x2: number; y2: number; stops: Stop[] }): string {
  return `<linearGradient id="${id}" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}">${stopsMarkup(g.stops)}</linearGradient>`;
}

/** A complete, static (non-animated) logo as an SVG string, used for the favicon and app icons. */
export function logoSvgString(options: { rounded?: boolean; glyphScale?: number } = {}): string {
  const rounded = options.rounded ?? true;
  const scale = options.glyphScale ?? 1;
  const rays = logoRays()
    .map((r) => `<line x1="${r.x1}" y1="${r.y1}" x2="${r.x2}" y2="${r.y2}"/>`)
    .join("");
  const lines = (list: string[]) => list.map((d) => `<path d="${d}"/>`).join("");
  const glyph = `
    <g transform="translate(32 32) scale(${scale}) translate(-32 -32)">
      <circle cx="${SUN.x}" cy="${SUN.y}" r="27" fill="url(#k-glow)"/>
      <g stroke="${COLORS.ray}" stroke-width="2.5" stroke-linecap="round">${rays}</g>
      <circle cx="${SUN.x}" cy="${SUN.y}" r="${SUN.r}" fill="url(#k-sun)"/>
      <path d="${COVER}" fill="${COLORS.cover}"/>
      <path d="${PAGE_LEFT}" fill="url(#k-pl)"/>
      <path d="${PAGE_RIGHT}" fill="url(#k-pr)"/>
      <path d="M32 46V56.2" stroke="${COLORS.spine}" stroke-width="1.2" stroke-linecap="round"/>
      <g stroke="${COLORS.line}" stroke-width="1" stroke-linecap="round" fill="none" opacity="0.7">${lines(PAGE_LINES_LEFT)}${lines(PAGE_LINES_RIGHT)}</g>
      <path d="${SPARKLE_BIG}" fill="${COLORS.sparkle}"/>
      <path d="${SPARKLE_SMALL}" fill="${COLORS.sparkle}" opacity="0.8"/>
    </g>`;
  const radius = rounded ? 16 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    ${linear("k-tile", GRADIENTS.tile)}${linear("k-rim", GRADIENTS.rim)}${linear("k-sun", GRADIENTS.sun)}${linear("k-pl", GRADIENTS.pageLeft)}${linear("k-pr", GRADIENTS.pageRight)}
    <radialGradient id="k-glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffd477" stop-opacity="0.75"/><stop offset="100%" stop-color="#ffd477" stop-opacity="0"/></radialGradient>
    <radialGradient id="k-sheen" cx="28%" cy="18%" r="70%"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.2"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="64" height="64" rx="${radius}" fill="url(#k-tile)"/>
  <rect width="64" height="64" rx="${radius}" fill="url(#k-sheen)"/>${glyph}
  ${rounded ? `<rect x="0.75" y="0.75" width="62.5" height="62.5" rx="15.3" fill="none" stroke="url(#k-rim)" stroke-width="1.5"/>` : ""}
</svg>
`;
}
