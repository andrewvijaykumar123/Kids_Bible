import type { FigKind } from "./spec";

export type Trait = "young" | "giant";

/**
 * Who appears in each well-known story, checked by hand. Keyword matching alone cast the wrong
 * people, such as an adult Jesus at his own birth. Letters: m man, w woman, c child, k king,
 * a angel, s shepherd, r warrior, p prophet, j Jesus; "y" adds a beardless youth, "g" a giant.
 */
const CAST = `
the-world-god-made m w|the-garden-of-eden m w|the-first-temptation w m|east-of-eden m w|cain-and-abel m s|enoch-walks-with-god p|noah-builds-the-ark p my w|the-rainbow-promise p w my|the-tower-of-babel m m my
the-call-of-abram p w|abram-in-egypt p w k|abraham-and-lot-part-ways p m|abram-rescues-lot p r|the-stars-and-the-covenant p|hagar-is-seen w a|abraham-the-new-name p w|three-visitors-at-mamre p m m|abraham-pleads-for-sodom p|lot-flees-sodom m w a
abraham-and-abimelech p k|the-joy-of-isaac w p|hagar-and-ishmael-in-the-desert w c a|abraham-and-isaac-climb p c|sarah-is-laid-to-rest p my|rebekah-at-the-well w m|jacob-and-esau my m|the-birthright-and-blessing p my w|isaac-digs-the-wells m m|jacobs-ladder my a|jacob-meets-rachel m w
a-messy-family-looms w w m|jacob-leaves-laban m w|jacob-wrestles m a|the-reunion-with-esau m m|back-to-bethel m w|josephs-dreams my p|joseph-is-sold my m m|joseph-in-egypt my m|the-prisoners-dreams my m m|pharaohs-dreams k my|joseph-governs-egypt k|the-brothers-come k m m|benjamins-silver-cup k my m|joseph-reveals-himself k m my
a-family-reunited k p|jacob-blesses-ephraim-and-manasseh p c c|jacob-blesses-the-sons p m my|josephs-last-promise p m|shiphrah-and-puah w w|the-birth-of-moses w w c|moses-runs-to-midian m w|the-burning-bush p|moses-and-the-staff p|moses-before-pharaoh p k|the-plagues p k|the-passover m w c|crossing-the-red-sea p w m|the-song-at-the-sea w w p
water-at-marah p w|manna-and-quail w c p|the-sabbath-lesson m w c|water-from-the-rock p w|moses-hands-held-up p m m|jethro-shares-the-weight p p|the-sinai-covenant p m|the-ten-commandments p|the-golden-calf p m|moses-sees-gods-mercy p|the-tabernacle p m w|the-day-of-atonement p|miriam-and-aaron-speak-against-moses w p m|the-twelve-spies r r|korah-rebels p m|aarons-staff-blossoms p m
moses-strikes-the-rock p m|the-bronze-serpent p w|balaams-donkey m a|the-daughters-of-zelophehad w w p|joshua-is-chosen p r|hear-o-israel p w c|choose-life p|moses-sees-the-land p|be-strong-and-courageous r|rahab-and-the-spies w my m|crossing-the-jordan r p|the-walls-of-jericho r r p|the-gibeonite-promise r m m|calebs-mountain r|joshua-chooses-faithfulness r m w
deborah-leads-israel w r|gideon-is-called my a|gideons-fleece m|gideons-small-army r m|samson-is-born w m a|samson-and-the-lion m|samson-and-delilah m w|samson-final-rescue m c|ruth-chooses-loyalty w w|ruth-gleans-in-the-field w m|boaz-and-the-redeemer m w|hannah-prays w p|hannah-gives-samuel w c p|samuel-hears-god c p|the-ark-comes-home m m|stone-of-help p|israel-asks-for-a-king p m|saul-is-anointed p m|jonathans-daring-climb r my
sauls-second-chance k p|david-is-anointed sy p|david-plays-for-saul sy k|david-and-goliath rg sy|jonathan-and-david sy my|michal-helps-david-escape w my|david-at-nob my p|david-spares-saul my k|abigail-intervenes w r|david-spares-saul-again r k|saul-and-the-medium-at-endor k w|david-at-ziklag r|the-end-of-sauls-story k r|davids-song-for-saul-and-jonathan k|david-becomes-king k m|the-ark-comes-to-jerusalem k m w|god-promises-david k p|kindness-to-mephibosheth k my|davids-difficult-choice k p|absaloms-rebellion k my
davids-song-of-praise k|three-brave-men-and-the-water r r r|davids-census k p|solomon-asks-for-wisdom k|the-temple-is-built k m|the-queen-of-sheba w k|solomons-warning k|the-kingdom-divides k m|jeroboams-golden-calves k|the-man-of-god-from-judah p k|elijah-and-the-ravens p|the-widow-of-zarephath w p c|elijah-on-mount-carmel p k|the-still-small-voice p|elisha-is-called p my|naboths-vineyard m k|elijah-is-taken-up p m|elishas-oil p w c
the-shunammites-room w p m|elisha-and-the-poison-stew p m|naaman-is-healed r p|gehazis-greed p m|the-floating-axe-head p m|chariots-of-fire p my|the-siege-is-lifted m m|joash-the-boy-king c p|hezekiah-prays k|the-shadow-goes-back k p|josiah-finds-the-scroll ky p|jerusalem-falls m w|jehoshaphats-singers k m w|uzziahs-pride k p|manasseh-turns-back k|cyrus-allows-the-return k m|the-temple-foundation p m|ezra-travels-to-jerusalem p m
nehemiah-prays-and-plans m k|the-wall-is-rebuilt m m w|the-wall-is-finished m m w|ezra-reads-the-law p m w|esther-becomes-queen w k|mordecai-stands-firm m w|esther-goes-to-the-king w k|the-kings-sleepless-night k m|the-deliverance-of-purim w m c|jobs-loss m|job-meets-god m|jeremiahs-call my|the-potters-house p m|the-weeping-prophet p|jeremiah-and-the-yoke p|the-king-burns-the-scroll k p|jeremiah-in-the-cistern p
ezekiels-watchman p|a-new-heart p|the-valley-of-dry-bones p|the-river-from-the-temple p a|daniel-and-his-friends my my my|the-dream-of-the-statue k my|the-fiery-furnace my my a|the-humbled-king k|the-writing-on-the-wall k p|the-lions-den p a|daniels-vision-of-hope p a|daniel-prays-for-his-people p|susanna-and-the-elders w my m|bel-and-the-dragon k p|jonah-runs-away p m|jonah-prays-in-the-fish p|jonahs-second-chance p m|jonah-learns-mercy p
the-temple-is-rededicated r p m|tobit-and-the-angel-raphael p my a|the-seven-brothers-and-their-mother w my my|judith-saves-bethulia w w
josephs-dream m a|the-magi-follow-the-star k k k|the-flight-to-egypt m w|the-baptism-of-jesus j p|two-blind-men-see j m m|johns-question p m|wheat-and-weeds m m|the-priceless-pearl m m|jesus-walks-on-water j m|the-canaanite-womans-faith j w|peters-confession j m|the-unforgiving-servant k m|workers-in-the-vineyard m m my|the-triumphal-entry j c w|the-two-sons m my my|the-wedding-banquet k m w|the-ten-bridesmaids w w w|the-talents m m my
judas-betrays-jesus j m|gethsemane j|jesus-is-laid-in-the-tomb m m w|the-great-commission j m m|the-first-disciples j m m|peters-mother-in-law j w|jesus-heals-a-leper j m|the-paralytic-is-healed j m m|jesus-chooses-the-twelve j m m|the-growing-seed m|jesus-calms-the-storm j m m|a-man-set-free j m|jairus-and-the-woman j w m|jesus-sends-the-twelve j m m|the-death-of-john-the-baptist p|feeding-the-five-thousand j c m
jesus-heals-a-deaf-man j m|the-blind-man-at-bethsaida j m|the-boy-and-the-unclean-spirit j my m|who-is-greatest j c m|jesus-blesses-the-children j c c|the-rich-young-ruler j my|bartimaeus-cries-out j m|jesus-clears-the-temple j m|the-widows-offering w j|zechariahs-promise p a|marys-visit-from-gabriel w a|mary-visits-elizabeth w w|john-the-baptist-is-born w p|the-birth-of-jesus w m|the-shepherds-hear-good-news s sy a|simeon-and-anna p w m
the-child-jesus-at-the-temple c p p|john-prepares-the-way p m w|nazareth-rejects-jesus j m m|the-catch-of-fish j m m|the-sabbath-healing j m|the-centurions-servant j r|the-widow-of-nains-son j w my|the-sinful-woman j w m|the-transfiguration j p p|the-good-neighbour m m|mary-and-martha j w w|a-friend-at-midnight m m|the-rich-fool m|the-bent-woman-is-healed j w|the-great-banquet m m w|the-lost-sheep s|the-lost-coin w|the-prodigal-son p my
the-shrewd-manager m m|the-rich-man-and-lazarus m m|the-ten-lepers j m m|the-persistent-widow w m|the-pharisee-and-the-tax-collector p m|zacchaeus-climbs-a-tree j m|the-last-supper j m m|peter-denies-jesus m w|the-crucifixion w m|the-first-easter w w a|the-road-to-emmaus j m m|nathanael-under-the-fig-tree j m|the-wedding-at-cana j w m|nicodemus-comes-at-night j p|the-samaritan-woman j w|the-officials-son j m|the-man-at-the-pool j m
the-woman-caught-in-sin j w|the-man-born-blind j m|the-good-shepherd j|lazarus-comes-out j w m|mary-anoints-jesus j w|jesus-washes-the-feet j m m|jesus-is-arrested j r|jesus-before-pilate j k|mary-magdalene-meets-jesus w j|thomas-sees-jesus j m|breakfast-on-the-beach j m m|the-ascension j m m|waiting-together-in-prayer m w m|pentecost m w m|the-early-community m w c|the-lame-man-is-healed m m|peter-speaks-with-courage m p|the-generous-community m w
ananias-and-sapphira m w|the-apostles-freed-and-gamaliel a m|the-seven-helpers m w my|stephen-the-faithful-witness my m|philip-in-samaria m w|the-ethiopian-reads m m|saul-meets-jesus m j|saul-escapes-in-a-basket m m|aeneas-is-healed m m|dorcas-is-raised w m|cornelius-welcomes-peter r m|the-church-at-antioch m m w|peter-escapes-prison m a|paul-and-barnabas-sent m m|healing-at-lystra m m|the-jerusalem-council m p m|paul-and-barnabas-disagree m m|timothy-joins-the-mission m my w
the-call-to-macedonia m m|lydia-opens-her-home w m|the-philippian-jailer m m r|the-berean-listeners m w|paul-at-mars-hill m m|priscilla-and-aquila w m|apollos-learns-more w m my|the-riots-in-ephesus m m|eutychus-is-raised m my|pauls-farewell-at-miletus m m|paul-is-arrested m r|pauls-nephew-warns-him my m|paul-before-felix-and-festus m k|paul-before-agrippa m k|the-shipwreck m r|safe-on-malta m m w|rome-at-last m r|john-sees-jesus p j|the-throne-of-heaven a p|worthy-is-the-lamb a|the-great-crowd m w c
`;

const KINDS: Record<string, FigKind> = { m: "man", w: "woman", c: "child", k: "king", a: "angel", s: "shepherd", r: "warrior", p: "prophet", j: "jesus" };
const TRAITS: Record<string, Trait> = { y: "young", g: "giant" };

const BY_SLUG = new Map(
  CAST.trim()
    .split(/[|\n]/u)
    .map((row) => {
      const [slug, ...codes] = row.trim().split(" ");
      return [slug, codes.map((code) => ({ kind: KINDS[code[0]], trait: TRAITS[code[1] ?? ""] as Trait | undefined }))] as const;
    }),
);

export const CAST_SLUGS: readonly string[] = [...BY_SLUG.keys()];

export function castFor(slug: string): { figs: [FigKind, number][]; traits: (Trait | undefined)[] } | null {
  const cast = BY_SLUG.get(slug);
  if (!cast) return null;
  const places = cast.length === 1 ? [48] : cast.length === 2 ? [34, 62] : [24, 48, 74];
  return { figs: cast.map(({ kind }, i): [FigKind, number] => [kind, places[i]]), traits: cast.map(({ trait }) => trait) };
}
