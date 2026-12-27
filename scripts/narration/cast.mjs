/** Kokoro voices, by the part they play. */
export const VOICES = {
  narrator: "af_heart",
  holy: "bm_george", // God, Jesus and the Holy Spirit
  man: "am_michael",
  ruler: "am_fenrir",
  woman: "af_bella",
  angel: "bf_emma",
};

const list = (text) => text.trim().split(/\s+/u);

/** Who speaks in each story. A quotation in a story that is not listed is read by the narrator, as Scripture. */
const HOLY = list(`three-visitors-at-mamre the-burning-bush moses-sees-gods-mercy gideon-is-called david-is-anointed solomon-asks-for-wisdom
  the-invitation-to-the-thirsty the-servant-brings-light jeremiahs-call the-new-covenant a-letter-to-the-exiles the-valley-of-dry-bones a-new-heart
  habakkuk-asks-why jonah-learns-mercy zechariahs-night-visions malachis-messenger malachis-faithful-remnant the-baptism-of-jesus the-temptation-of-jesus
  the-first-disciples nicodemus-comes-at-night the-officials-son nazareth-rejects-jesus the-catch-of-fish jesus-heals-a-leper the-paralytic-is-healed
  matthew-follows-jesus the-man-at-the-pool jesus-calms-the-storm jairus-and-the-woman two-blind-men-see feeding-the-five-thousand jesus-walks-on-water
  peters-confession the-transfiguration who-is-greatest the-unforgiving-servant the-good-neighbour mary-and-martha the-lords-prayer a-friend-at-midnight
  the-rich-fool the-rich-young-ruler lazarus-comes-out zacchaeus-climbs-a-tree bartimaeus-cries-out jesus-clears-the-temple render-to-caesar
  the-greatest-commandment the-fig-tree-lesson the-ten-bridesmaids the-sheep-and-the-goats the-last-supper jesus-washes-the-feet gethsemane jesus-is-arrested
  the-crucifixion thomas-sees-jesus breakfast-on-the-beach the-great-commission the-good-shepherd the-vine-and-branches the-bread-of-life living-water
  the-light-of-the-world the-wedding-banquet saul-meets-jesus cornelius-welcomes-peter paul-and-barnabas-sent a-better-covenant letters-to-the-churches
  the-river-of-life no-more-tears the-beatitudes job-meets-god isaiahs-call haggai-calls-the-builders`);
const MAN = list(`cain-and-abel abraham-pleads-for-sodom joseph-reveals-himself moses-before-pharaoh crossing-the-red-sea the-song-at-the-sea
  jethro-shares-the-weight nadab-and-abihu joshua-chooses-faithfulness samson-final-rescue samuel-hears-god sauls-second-chance david-and-goliath
  davids-difficult-choice davids-census absaloms-rebellion davids-song-of-praise elijah-on-mount-carmel ezra-reads-the-law the-wall-is-rebuilt
  esther-goes-to-the-king jobs-loss the-fiery-furnace the-writing-on-the-wall jonahs-second-chance micahs-call-to-justice habakkuks-song
  the-centurions-servant johns-question the-prodigal-son the-triumphal-entry the-talents jesus-before-pilate the-two-sons the-barren-fig-tree
  the-lame-man-is-healed stephen-the-faithful-witness the-ethiopian-reads dorcas-is-raised healing-at-lystra the-philippian-jailer the-riots-in-ephesus
  eutychus-is-raised paul-is-arrested more-than-conquerors rejoice-in-the-lord faith-in-trials the-throne-of-heaven worthy-is-the-lamb`);
const WOMAN = list(`rebekah-at-the-well ruth-chooses-loyalty marys-visit-from-gabriel mary-visits-elizabeth the-canaanite-womans-faith the-lost-coin
  peter-denies-jesus lydia-opens-her-home`);
const ANGEL = list("the-shepherds-hear-good-news the-first-easter");
const RULER = list("paul-before-agrippa");

const BY_STORY = new Map([
  ...HOLY.map((slug) => [slug, "holy"]), ...MAN.map((slug) => [slug, "man"]), ...WOMAN.map((slug) => [slug, "woman"]),
  ...ANGEL.map((slug) => [slug, "angel"]), ...RULER.map((slug) => [slug, "ruler"]),
]);

/** Sayings by someone other than the story's main speaker. */
const EXCEPTIONS = [
  ["job-meets-god", /^I had heard/u, "man"], ["isaiahs-call", /^Holy, holy/u, "angel"], ["isaiahs-call", /^(?:Here am I|Send me)/u, "man"],
  ["haggai-calls-the-builders", /^Give careful/u, "man"], ["esther-goes-to-the-king", /^and if I perish/u, "woman"],
  ["jesus-heals-a-leper", /^If you are willing/u, "man"], ["jesus-calms-the-storm", /^Teacher/u, "man"], ["jairus-and-the-woman", /^If I only/u, "woman"],
  ["two-blind-men-see", /^(?:Have mercy|Yes, Lord)/u, "man"], ["the-canaanite-womans-faith", /^Woman/u, "holy"], ["peters-confession", /^You are/u, "man"],
  ["bartimaeus-cries-out", /^(?:Jesus, Son|Rabbi)/u, "man"], ["render-to-caesar", /^Caesar's/u, "man"], ["the-ten-bridesmaids", /^Here's/u, "man"],
  ["jesus-before-pilate", /^Are you/u, "ruler"], ["thomas-sees-jesus", /^My Lord/u, "man"], ["breakfast-on-the-beach", /^It is the Lord/u, "man"],
  ["the-bread-of-life", /^You have the words/u, "man"], ["saul-meets-jesus", /^Who are you/u, "man"], ["grace-is-enough", /^My grace/u, "holy"],
  ["love-made-complete", /^Dear friends/u, "man"], ["the-throne-of-heaven", /^Holy/u, "angel"], ["no-more-tears", /^(?:Look|There will be)/u, "angel"],
];

/** Lines in the middle of a long saying, which carry no quotation marks of their own. */
const WITHIN_A_SAYING = [
  ["the-great-commission", /^Therefore go and make disciples/u, "holy"],
  ["no-more-tears", /^(?:God's dwelling place is now|He will wipe every tear)/u, "angel"],
];

export const roleOfWholeLine = (slug, line) => WITHIN_A_SAYING.find(([story, pattern]) => story === slug && pattern.test(line))?.[2] ?? null;

export function roleFor(slug, saying) {
  const words = saying.replace(/^[^\p{L}]+/u, "");
  return EXCEPTIONS.find(([story, pattern]) => story === slug && pattern.test(words))?.[2] ?? BY_STORY.get(slug) ?? "narrator";
}
