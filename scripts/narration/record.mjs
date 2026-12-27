/**
 * Records the story narration with Kokoro, a free (Apache 2.0) voice that runs on this computer.
 *
 * The voice is large and only needed for recording, so it is not one of the app's dependencies. In a folder outside the project:
 *   npm install kokoro-js@1.2.1 @breezystack/lamejs@1.2.7
 * then, from the project:
 *   node scripts/narration/record.mjs <that folder>
 *
 * Only lines without a recording are made. `--part 1/3` does a third of them, so that several can run at once;
 * `--only <story>` limits it to one story; `--list` shows the cast and sounds without recording; `--prune` deletes unused recordings.
 */
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { roleFor, roleOfWholeLine, VOICES } from "./cast.mjs";
import { toPhonemes } from "./pronunciation.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const args = process.argv.slice(2);
const tools = pathToFileURL(path.join(path.resolve(args[0]), "package.json")).href;
// The app's own code decides where lines begin and end, so read its TypeScript the way the app does.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("tools:")) return next(specifier.slice(6), { ...context, parentURL: tools });
    const base = specifier.startsWith("@/")
      ? path.join(root, "src", specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.endsWith(".ts")
        ? path.resolve(path.dirname(new URL(context.parentURL).pathname.replace(/^\/(?=\w:)/u, "").replaceAll("%20", " ")), specifier)
        : null;
    const file = base && [`${base}.ts`, path.join(base, "index.ts")].find((candidate) => existsSync(candidate));
    return file ? { url: pathToFileURL(file).href, shortCircuit: true } : next(specifier, context);
  },
});
const source = (file) => import(pathToFileURL(path.join(root, "src", file)).href);
const [{ STORIES }, { withBrief }, { narrationLines, narrationUrl }, { tellStory, voices }] = await Promise.all([
  source("content/stories/index.ts"), source("content/stories/briefs/index.ts"), source("lib/narration.ts"), source("lib/storyteller.ts"),
]);

const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : null);
const [part, parts] = (option("--part") ?? "1/1").split("/").map(Number);
const only = option("--only");

const lines = new Map();
for (const story of STORIES.map(withBrief))
  for (const variant of Object.values(story.variants))
    for (const { text } of variant.pages.flatMap(narrationLines)) {
      const url = narrationUrl(text);
      if (lines.has(url) && lines.get(url).text !== text) throw new Error(`Two lines share ${url}`);
      if (!lines.has(url)) lines.set(url, { text, slug: story.slug });
    }

if (args.includes("--prune")) {
  const folder = path.dirname(path.join(root, "public", lines.keys().next().value));
  for (const file of readdirSync(folder)) if (![...lines.keys()].some((url) => url.endsWith(`/${file}`))) rmSync(path.join(folder, file));
}

/** One voice at a time: who speaks, the words, and how fast. */
function takes({ text, slug }) {
  const whole = roleOfWholeLine(slug, text);
  return voices(text).map((piece) => {
    const role = whole ?? (piece.spoken ? roleFor(slug, piece.text) : "narrator");
    const own = role !== "narrator";
    const beats = tellStory(piece.text);
    const tone = beats.reduce((sum, beat) => sum + beat.rate * beat.text.length, 0) / piece.text.length;
    const words = piece.text.trim().replace(/[“”‘]|(?<!\p{L})'|'(?!\p{L})|’(?!\p{L})/gu, "").trim();
    return {
      role,
      words,
      // A comma before a saying keeps the voice up, as if waiting for the speaker.
      speed: role === "holy" ? 0.84 : own ? (/!/u.test(piece.text) ? 1.02 : 0.94) : 0.92 * tone,
    };
  }).filter((take) => /[\p{L}\p{N}]/u.test(take.words));
}

const wanted = [...lines].filter(([, line], i) => i % parts === part - 1 && (!only || line.slug === only));
const { phonemize } = await import("tools:phonemizer");
const sounds = (take) => toPhonemes(take.words, phonemize, VOICES[take.role].startsWith("b") ? "en" : "en-us");

if (args.includes("--list")) {
  for (const [url, line] of wanted) for (const take of takes(line)) console.log(url, line.slug, take.role, take.speed.toFixed(2), take.words, `[${await sounds(take)}]`);
  process.exit(0);
}

const { KokoroTTS } = await import("tools:kokoro-js");
const { Mp3Encoder } = await import("tools:@breezystack/lamejs");
const voice = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "fp32", device: "cpu" });
const RATE = 24_000;
const silence = (seconds) => new Float32Array(Math.round(seconds * RATE));

/** Speaks one take, trimmed and at an even loudness. */
async function perform(take) {
  const { input_ids } = voice.tokenizer(await sounds(take), { truncation: true });
  const { audio } = await voice.generate_from_ids(input_ids, { voice: VOICES[take.role], speed: take.speed });
  const quiet = (value) => Math.abs(value) < 0.008;
  let start = audio.findIndex((value) => !quiet(value));
  let end = audio.findLastIndex((value) => !quiet(value));
  if (start < 0) throw new Error(`Silent: ${take.words}`);
  start = Math.max(0, start - 960);
  end = Math.min(audio.length, end + 2400);
  const out = audio.slice(start, end);
  const gain = 0.085 / Math.sqrt(out.reduce((sum, value) => sum + value * value, 0) / out.length);
  return out.map((value, i) => Math.max(-0.97, Math.min(0.97, value * gain * Math.min(1, i / 240, (out.length - i) / 1200))));
}

let made = 0;
let seconds = 0;
for (const [url, line] of wanted) {
  const file = path.join(root, "public", url);
  if (existsSync(file)) continue;
  const pieces = [silence(0.05)];
  const cast = takes(line);
  for (const [i, take] of cast.entries()) pieces.push(await perform(take), silence(i < cast.length - 1 ? 0.22 : 0.6));
  const length = pieces.reduce((sum, piece) => sum + piece.length, 0);
  // This encoder writes silence at 32 kbit/s.
  const encoder = new Mp3Encoder(1, RATE, 40);
  const chunks = pieces.map((piece) => encoder.encodeBuffer(Int16Array.from(piece, (value) => Math.round(value * 32767))));
  mkdirSync(path.dirname(file), { recursive: true });
  const mp3 = Buffer.concat([...chunks, encoder.flush()].map((chunk) => Buffer.from(chunk.buffer, chunk.byteOffset, chunk.byteLength)));
  // Frames without sound are filled with zeros.
  if (mp3.reduce((count, byte) => count + (byte === 0 ? 1 : 0), 0) > mp3.length / 2) throw new Error(`Silent recording: ${line.text}`);
  writeFileSync(file, mp3);
  made += 1;
  seconds += length / RATE;
  const pace = line.text.length / (length / RATE);
  if (pace < 7 || pace > 20) console.log(`Check: ${pace.toFixed(1)} letters a second in ${url} “${line.text}”`);
  if (made % 100 === 0) console.log(`${made} recorded`);
}
console.log(`Finished part ${part}: ${made} recorded, ${(seconds / 60).toFixed(0)} minutes`);
