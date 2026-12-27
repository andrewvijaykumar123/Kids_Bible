export interface Saga {
  id: string;
  title: string;
  line: string;
  slugs: readonly string[];
}

/** Stories that play one after another as a film series. Each story belongs to one saga at most. */
export const SAGAS: readonly Saga[] = [
  { id: "beginnings", title: "In the Beginning", line: "From the first light to the rainbow", slugs: ["the-world-god-made", "the-garden-of-eden", "the-first-temptation", "cain-and-abel", "noah-builds-the-ark", "the-rainbow-promise", "the-tower-of-babel"] },
  { id: "joseph", title: "Joseph the Dreamer", line: "A pit, a prison and a palace", slugs: ["josephs-dreams", "joseph-is-sold", "joseph-in-egypt", "the-prisoners-dreams", "pharaohs-dreams", "the-brothers-come", "joseph-reveals-himself"] },
  { id: "exodus", title: "Out of Egypt", line: "Moses and the road to freedom", slugs: ["the-birth-of-moses", "the-burning-bush", "moses-before-pharaoh", "the-plagues", "the-passover", "crossing-the-red-sea", "manna-and-quail", "the-ten-commandments"] },
  { id: "david", title: "David, Shepherd and King", line: "A boy, a giant and a crown", slugs: ["david-is-anointed", "david-plays-for-saul", "david-and-goliath", "jonathan-and-david", "david-spares-saul", "david-becomes-king", "god-promises-david"] },
  { id: "courage", title: "Hearts of Courage", line: "Lions, fire and a brave queen", slugs: ["gideons-small-army", "elijah-on-mount-carmel", "the-fiery-furnace", "the-lions-den", "esther-goes-to-the-king", "jonah-runs-away", "the-wall-is-finished"] },
  { id: "christmas", title: "The First Christmas", line: "Good news of great joy", slugs: ["marys-visit-from-gabriel", "josephs-dream", "the-birth-of-jesus", "the-shepherds-hear-good-news", "the-magi-follow-the-star", "simeon-and-anna"] },
  { id: "jesus", title: "Walking with Jesus", line: "Wonders beside the lake", slugs: ["the-baptism-of-jesus", "the-wedding-at-cana", "the-catch-of-fish", "jesus-calms-the-storm", "feeding-the-five-thousand", "jesus-walks-on-water", "zacchaeus-climbs-a-tree", "lazarus-comes-out"] },
  { id: "easter", title: "The Road to Easter", line: "The greatest story of love", slugs: ["the-triumphal-entry", "the-last-supper", "gethsemane", "the-crucifixion", "the-first-easter", "the-road-to-emmaus", "breakfast-on-the-beach", "the-ascension"] },
];

/** The story that follows this one in its saga, if there is one. */
export function nextInSaga(slug: string): { saga: Saga; slug: string } | null {
  for (const saga of SAGAS) {
    const at = saga.slugs.indexOf(slug);
    if (at >= 0) return at + 1 < saga.slugs.length ? { saga, slug: saga.slugs[at + 1] } : null;
  }
  return null;
}
