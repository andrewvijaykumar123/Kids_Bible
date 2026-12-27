import type { FigKind, PropId, SceneSpec } from "@/components/scene/spec";

export type Move = "poster" | "crane" | "track" | "aerial" | "low" | "behind" | "push" | "orbit" | "two" | "free";

export interface Shot {
  move: Move;
  /** Which prop or person the camera favours. */
  prop?: number;
  figure?: number;
}

export interface FilmLine extends Shot {
  page: number;
  text: string;
  /** From this line on, the storm has passed. */
  calm: boolean;
}

const PEACE = /\bbe still\b|\bcalm(?:ed|s)?\b|\bstillness\b|(?:rain|storm|wind|waters?|flood) (?:had |has )?(?:stop|ceas|end|die|went down|goes? down|dropp|sank|recede)|\bdry (?:land|ground)\b|\brainbow\b|\bQuiet!/iu;

const PROP_WORDS: Record<PropId, RegExp> = {
  ark: /\bark\b|boat/i, rainbow: /rainbow|bow in/i, tablets: /command|law|tablet|stone/i, staff: /staff|rod\b/i, harp: /harp|sing|sang|song|music|psalm/i,
  sling: /sling|stone/i, boat: /boat|ship|sail/i, cross: /cross|crucif/i, crown: /crown|king|queen/i, star: /\bstars?\b/i, manger: /manger|born|baby/i,
  fire: /fire|flame|burn|furnace/i, scroll: /scroll|read|wrote|word|letter|book/i, bread: /bread|loa(f|ves)|food|eat|ate|meal|supper/i, well: /well\b|water|drink|spring/i,
  tree: /tree|branch|fruit|fig|olive|vine/i, wall: /wall|gate|tower|city/i, lamp: /lamp|light/i, cup: /cup|wine|drink/i, net: /\bnets?\b/i, sword: /sword|fight|battle|army/i,
  ladder: /ladder|stair/i, cloud: /cloud|glory/i, chariot: /chariot|horse/i, throne: /throne|king|heaven/i, heart: /love|mercy|kind|heart/i, coin: /coin|money|silver|gold|paid|pay/i,
  stone: /stone|rock|tomb/i, altar: /altar|offer|sacrifice/i, tent: /tent|tabernacle|camp/i, dove: /dove|spirit|bird/i, sheep: /sheep|lamb|flock/i, lion: /lion/i, fish: /fish/i,
  donkey: /donkey|colt/i, camel: /camel/i, serpent: /serpent|snake/i, raven: /raven|bird/i, bull: /calf|bull|idol|ox/i, wheat: /wheat|grain|harvest|seed|field/i, jar: /\bjars?\b|oil|pot/i,
};
const FIGURE_WORDS: Partial<Record<FigKind, RegExp>> = {
  jesus: /jesus|teacher|\blord\b/i, angel: /angel|messenger/i, king: /king|pharaoh|herod/i, woman: /\bshe\b|woman|mother|mary|wife|queen/i, child: /child|boy|girl|son\b|baby/i,
  shepherd: /shepherd|david/i, warrior: /soldier|army|warrior|giant/i, prophet: /prophet|moses|elijah|\bhe said\b/i, man: /\bman\b|\bhe\b/i,
};

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function splitLines(page: string): string[] {
  const lines: string[] = [];
  const open = (text: string) => (text.match(/“/gu)?.length ?? 0) - (text.match(/”/gu)?.length ?? 0);
  for (const part of page.match(/[^.!?]+(?:[.!?]+[”’"')]*|$)/gu) ?? [page]) {
    const text = part.trim();
    if (!text) continue;
    const previous = lines.at(-1);
    // Keep a quotation, or the rest of a sentence after one, in the same caption.
    if (previous && (open(previous) > 0 || /^\p{Ll}/u.test(text)) && previous.length + text.length < 260) lines[lines.length - 1] = `${previous} ${text}`;
    else lines.push(text);
  }
  return lines;
}

const WIDE: Move[] = ["crane", "track", "aerial"];

/** Turns a story telling into an edited film: one camera shot for each sentence. */
export function buildFilm(spec: SceneSpec, pages: readonly string[], slug: string): FilmLine[] {
  const h = hash(slug);
  const film: FilmLine[] = [];
  const used = new Map<number, number>();
  const stormy = spec.sky === "storm" || spec.fx.includes("rain");
  let calm = false;
  pages.forEach((page, pageIndex) => {
    splitLines(page).forEach((text, i) => {
      const n = film.length;
      const last = film[n - 1];
      calm ||= stormy && n > 0 && PEACE.test(text);
      let shot: Shot;
      const prop = spec.props.findIndex((id, p) => PROP_WORDS[id].test(text) && last?.prop !== p && (used.get(p) ?? 0) < 3);
      const figure = spec.figs.findIndex(([kind], f) => FIGURE_WORDS[kind]?.test(text) && last?.figure !== f);
      if (i === 0) shot = { move: n === 0 ? "crane" : WIDE[(h + pageIndex) % WIDE.length] };
      else if (prop >= 0) {
        used.set(prop, (used.get(prop) ?? 0) + 1);
        shot = { move: "orbit", prop };
      } else if (figure >= 0) shot = { move: n % 2 ? "push" : "behind", figure };
      else {
        const cycle: Shot[] = [{ move: "low" }, { move: "push", figure: (n + h) % Math.max(1, spec.figs.length) }, { move: "track" }, { move: "two" }, { move: "behind", figure: h % Math.max(1, spec.figs.length) }, { move: "aerial" }];
        shot = cycle[(n + h) % cycle.length];
        if (last && last.move === shot.move) shot = cycle[(n + h + 1) % cycle.length];
      }
      film.push({ ...shot, page: pageIndex, text, calm });
    });
  });
  return film;
}

/** Time a caption needs to be read, in seconds. */
export function readSeconds(text: string, rate: number): number {
  return Math.max(3.2, (text.split(/\s+/u).length * 0.4) / Math.max(0.5, rate));
}
