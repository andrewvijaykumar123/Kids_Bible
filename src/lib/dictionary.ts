export interface EastonEntry {
  t: string;
  d: string;
}

const letterCache = new Map<string, Promise<EastonEntry[]>>();

function loadLetter(letter: string): Promise<EastonEntry[]> {
  const cached = letterCache.get(letter);
  if (cached) return cached;
  const request = fetch(`/dictionary/easton/${letter}.json`)
    .then((response) => {
      if (!response.ok) throw new Error("dictionary unavailable");
      return response.json() as Promise<EastonEntry[]>;
    })
    .then((list) => (Array.isArray(list) ? list.filter((e) => typeof e?.t === "string" && typeof e.d === "string") : []));
  letterCache.set(letter, request);
  request.catch(() => letterCache.delete(letter));
  return request;
}

/** Looks a word up in Easton's Bible Dictionary (public domain), trying simple plural forms. */
export async function lookupEaston(word: string): Promise<EastonEntry | null> {
  const clean = word.trim().toLowerCase().replace(/[^a-z' -]/g, "");
  if (!clean) return null;
  const forms = [clean, clean.replace(/'s$/, ""), clean.replace(/(ies)$/, "y"), clean.replace(/(es|s)$/, "")];
  for (const form of new Set(forms)) {
    const letter = form[0];
    if (!letter || letter < "a" || letter > "z") continue;
    try {
      const entries = await loadLetter(letter);
      const hit = entries.find((entry) => entry.t.toLowerCase() === form);
      if (hit) return hit;
    } catch {
      return null;
    }
  }
  return null;
}
