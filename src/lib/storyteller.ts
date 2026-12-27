/** One stretch of speech, told with its own pace and tone. */
export interface Beat {
  text: string;
  /** Where the beat starts inside the original text. */
  offset: number;
  /** Multiplies the pace the family chose. */
  rate: number;
  pitch: number;
  volume: number;
}

type Tone = Pick<Beat, "rate" | "pitch" | "volume">;

const SAYS =
  "(?:said|says?|saying|ask(?:s|ed|ing)?|answer(?:s|ed)|repl(?:y|ies|ied)|tells?|told|call(?:s|ed)|cr(?:y|ies|ied)|shout(?:s|ed)?|whisper(?:s|ed)|pray(?:s|ed)|promise[sd]|declare[sd]|command(?:s|ed)|sp(?:ea|o)k(?:s|e)|sings?|sang|warn(?:s|ed)|explain(?:s|ed))";
const LAST_SAYS = new RegExp(`^.*\\b${SAYS}\\b`, "su");
const SAYS_FIRST = new RegExp(`^${SAYS}\\b`, "u");
const MANNER = "(?:then|gently|softly|quietly|kindly|again|also|himself|stood up and|woke and|smiled and|turned and)";
/**
 * Matches the clause that introduces a saying, cut off after its last verb of speech. The speaker comes straight before
 * that verb, or opens the sentence (“Jesus sees two brothers, and he says”). “They said to Jesus” is not Jesus speaking.
 */
const speaker = (names: string, pronoun = "he") =>
  new RegExp(
    `\\b(?:${names}) (?:${MANNER} )?${SAYS}$|^${SAYS} (?:${names})\\b(?!’s|'s)|^\\W*(?:${names})\\b(?!’s|'s).*\\b(?:and|${pronoun}|then) (?:(?!s?he |they )\\p{Ll}+ )?${SAYS}$`,
    "su",
  );
const HOLY = speaker("Jesus|God|[Tt]he L(?:ord|ORD)|[Tt]he Father|[Vv]oice from heaven");
const HIGHER = speaker("[Ss]he|[Tt]he (?:woman|girl|boy|child|angel)|[Aa]n angel|Gabriel|Mary|Martha|Ruth|Naomi|Esther|Hannah|Sarah|Miriam|Rebekah", "she");
const DEEPER = speaker("Goliath|Pharaoh|[Tt]he (?:king|giant|soldiers?)|King \\w+|Herod|Saul|Pilate");
/** “He” may well be Jesus, so it is never raised or rushed. */
const HE = speaker("[Hh]e");

const HUSHED = /\b(?:whisper\w*|quiet\w*|silen\w+|soft\w*|gentl\w+|asleep|sleep\w*|slept|calm\w*|stillness|be still|peace\w*|night|prayed|wept|tears|died|buried)\b/iu;
const EXCITED = /\b(?:suddenly|ran|run|rush\w*|hurr\w+|raced|storm\w*|crash\w*|splash\w*|roar\w*|shout\w*|battle|charged|chas\w+|leap\w*|jump\w*|joy\w*|rejoic\w+|alive)\b/iu;

/** Chrome stops a single utterance after about fifteen seconds. */
const LONGEST = 170;

/** Breaks a long sentence at its natural breaths; every character is kept. */
function breathe(text: string): string[] {
  if (text.length <= LONGEST) return [text];
  const out: string[] = [];
  for (const part of text.match(/[^;:,—]+[;:,—]*\s*|[;:,—]+\s*/gu) ?? [text]) {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + part.length <= LONGEST) out[last] += part;
    else out.push(part);
  }
  return out;
}

/** Finds each quotation, in “double” or 'single' marks; apostrophes are not mistaken for quotes. */
export function quotations(text: string): { start: number; end: number; closed: boolean }[] {
  const out: { start: number; end: number; closed: boolean }[] = [];
  // A saying can run on from the page before: “Be clean.' Immediately the leprosy leaves.”
  const runsOn = /^[^"“”'‘’]*(?:(?<=\p{L})['’](?=\p{L})[^"“”'‘’]*)*[.,!?…]["”'’](?=\s|$)/u.exec(text)?.[0].length ?? 0;
  if (runsOn) out.push({ start: 0, end: runsOn, closed: true });
  let start = -1;
  let single = false;
  for (let i = runsOn; i < text.length; i += 1) {
    const mark = text[i];
    const before = text[i - 1] ?? " ";
    const after = text[i + 1] ?? " ";
    if (start < 0) {
      if (mark === "“" || (/["'‘]/u.test(mark) && /[\s(—]/u.test(before) && /[\p{L}\p{N}]/u.test(after))) {
        start = i;
        single = mark === "'" || mark === "‘";
      }
      continue;
    }
    // “don't” and “the slaves' work” hold apostrophes, not the end of what is said.
    const apostrophe = /\p{L}/u.test(after) || (before === "s" && /^\s\p{Ll}(?:[^'‘’]|(?<=\p{L})['’](?=\p{L}))*(?<!\s)['’]/u.test(text.slice(i + 1)));
    if (single ? /['’]/u.test(mark) && !apostrophe : /["”]/u.test(mark)) {
      out.push({ start, end: i + 1, closed: true });
      start = -1;
    }
  }
  if (start >= 0) out.push({ start, end: text.length, closed: false });
  return out;
}

/** Narration and spoken words, in order. A quoted phrase such as “storm prayer” stays in the narration. */
export function voices(text: string): { text: string; spoken: boolean }[] {
  const out: { text: string; spoken: boolean }[] = [];
  let from = 0;
  for (const { start, end } of quotations(text)) {
    if (!/[.,!?…—]["”'’]?$/u.test(text.slice(start, end))) continue;
    const next = end + text.slice(end).search(/\S|$/u);
    if (start > from) out.push({ text: text.slice(from, start), spoken: false });
    out.push({ text: text.slice(start, next), spoken: true });
    from = next;
  }
  if (from < text.length) out.push({ text: text.slice(from), spoken: false });
  return out;
}

function narration(sentence: string): Tone {
  if (HUSHED.test(sentence)) return { rate: 0.9, pitch: 0.96, volume: 0.9 };
  if (EXCITED.test(sentence) || /!/u.test(sentence)) return { rate: 1.06, pitch: 1.05, volume: 1 };
  if (/\?\s*$/u.test(sentence)) return { rate: 0.96, pitch: 1.05, volume: 1 };
  return { rate: 0.98, pitch: 1, volume: 1 };
}

function character(sentence: string, around: string): Tone {
  const pitch = HOLY.test(around) ? 0.9 : DEEPER.test(around) ? 0.84 : HIGHER.test(around) ? 1.14 : HE.test(around) ? 0.96 : 1.08;
  if (/whisper|quietly|softly/iu.test(around)) return { rate: 0.88, pitch, volume: 0.8 };
  // The words of God and Jesus are given room rather than shouted.
  if (pitch === 0.9 || pitch === 0.96) return { rate: 0.92, pitch, volume: 1 };
  if (/!/u.test(sentence)) return { rate: 1.08, pitch: pitch + 0.05, volume: 1 };
  return { rate: 1, pitch, volume: 1 };
}

/** Directs a passage the way a storyteller would: characters, hushed moments and excitement. */
export function tellStory(text: string): Beat[] {
  const beats: Beat[] = [];
  const parts = voices(text);
  let offset = 0;
  parts.forEach((part, index) => {
    const before = parts[index - 1]?.text.split(/[.!?]\s/u).at(-1) ?? "";
    const next = parts[index + 1]?.text ?? "";
    // “Help!” Jesus said, “Peace.”: words that lead into the next quotation belong to that one.
    const leadsOn = /[,:]\s*$/u.test(next) && !/,["”'’]?\s*$/u.test(part.text);
    const intro = LAST_SAYS.exec(before)?.[0];
    const outro = leadsOn ? "" : next.split(/[.!?,]/u)[0].trim();
    const around = intro ?? (SAYS_FIRST.test(outro) ? outro : (LAST_SAYS.exec(outro)?.[0] ?? ""));
    for (const sentence of part.text.match(/[^.!?…]+[.!?…]*["”’')\]]*\s*|[.!?…"”’')\]]+\s*/gu) ?? [part.text]) {
      const tone = part.spoken ? character(sentence, around) : narration(sentence);
      for (const piece of breathe(sentence)) {
        const previous = beats.at(-1);
        // Nothing to say in stray punctuation: keep it with the words before it.
        if (previous && !/[\p{L}\p{N}]/u.test(piece)) previous.text += piece;
        else beats.push({ text: piece, offset, ...tone });
        offset += piece.length;
      }
    }
  });
  return beats;
}
