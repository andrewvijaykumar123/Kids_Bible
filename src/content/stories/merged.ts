/** Near-duplicate stories folded into one; the old links forward to the kept story. */
export const MERGED_STORY_SLUGS: Readonly<Record<string, string>> = {
  "the-holy-coal": "isaiahs-call",
  "the-brave-prayer": "the-lions-den",
  "nathan-names-the-truth": "davids-difficult-choice",
  "the-cloud-fills-the-tent": "the-tabernacle",
  "the-promise-to-sarah": "three-visitors-at-mamre",
  "joseph-forgives": "joseph-reveals-himself",
};

/** The library story that takes over each merged story's day on the daily plan. */
export const MERGED_DAY_REPLACEMENTS: Readonly<Record<string, string>> = {
  "the-holy-coal": "hosea-and-gomer",
  "the-brave-prayer": "jeremiah-in-the-cistern",
  "nathan-names-the-truth": "davids-census",
  "the-cloud-fills-the-tent": "nadab-and-abihu",
  "the-promise-to-sarah": "abraham-pleads-for-sodom",
  "joseph-forgives": "josephs-last-promise",
};
