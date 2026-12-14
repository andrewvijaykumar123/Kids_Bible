export type Sky = "day" | "dawn" | "dusk" | "night" | "storm" | "fire" | "desert" | "gold";
export type Land =
  | "garden" | "desert" | "wilderness" | "river" | "sea" | "mountain" | "city" | "temple"
  | "palace" | "field" | "village" | "tomb" | "prison";
export type FigKind = "man" | "woman" | "child" | "king" | "angel" | "shepherd" | "warrior" | "prophet" | "jesus";
export type PropId =
  | "ark" | "rainbow" | "tablets" | "staff" | "harp" | "sling" | "boat" | "cross" | "crown" | "star"
  | "manger" | "fire" | "scroll" | "bread" | "well" | "tree" | "wall" | "lamp" | "cup" | "net"
  | "sword" | "ladder" | "cloud" | "chariot" | "throne" | "heart" | "coin" | "stone" | "altar"
  | "tent" | "dove" | "sheep" | "lion" | "fish" | "donkey" | "camel" | "serpent" | "raven"
  | "bull" | "wheat" | "jar";
export type Fx = "rain" | "flash" | "embers" | "sparkles" | "wind" | "shake" | "rays";

export interface SceneSpec {
  sky: Sky;
  land: Land;
  /** Hue shift in degrees so no two stories share exactly the same palette. */
  hue: number;
  /** Figures as [kind, x percent]. */
  figs: [FigKind, number][];
  /** Props; the first is the signature element that moves in the glimpse. */
  props: PropId[];
  fx: Fx[];
}

interface SceneInput {
  slug: string;
  title: string;
  scripture: string;
  theme: string;
  summary: string;
}

type Rule<T> = [RegExp, T];

const LAND_RULES: Rule<Land>[] = [
  [/\btomb\b|resurrection|burial|empty tomb|laid to rest/, "tomb"],
  [/prison|jail|dungeon|cistern|chains|arrested/, "prison"],
  [/flood|\bark\b|red sea|\bsea\b|boat|galilee|shipwreck|jonah|storm|fish|\bnet\b|shore|lake/, "sea"],
  [/river|jordan|\bwell\b|spring|baptis|nile|water|thirst/, "river"],
  [/mountain|sinai|carmel|transfigur|\bhill\b|ladder|\bmount\b|bethel/, "mountain"],
  [/temple|tabernacle|altar|synagogue|priest|worship|sabbath|ark of the covenant/, "temple"],
  [/palace|\bking\b|\bqueen\b|throne|pharaoh|court|esther|herod|pilate|kingdom divides/, "palace"],
  [/\bcity\b|\bwall\b|jericho|jerusalem|\bgate\b|rome|antioch|corinth|ephesus|athens|babylon|nineveh|council|siege|sodom/, "city"],
  [/wilderness|desert|manna|spies|exodus|hagar|bronze|midian|sinai|quail|serpent/, "wilderness"],
  [/field|harvest|vineyard|sower|seed|wheat|\bruth\b|farm|shepherd|sheep|flock|weeds|yeast|mustard/, "field"],
  [/garden|eden|creation|\btree\b|\bfig\b|\bvine\b|lilies/, "garden"],
  [/house|home|table|supper|banquet|wedding|meal|family|guest|upper room/, "village"],
];

const SKY_RULES: Rule<Sky>[] = [
  [/storm|thunder|plague|flood|earthquake|tempest|whirlwind/, "storm"],
  [/furnace|burning|fire|carmel|judgment|sodom|siege|war\b|battle/, "fire"],
  [/night|midnight|dream|vision|star|gethsemane|bethlehem|supper|prison|nicodemus|watch/, "night"],
  [/dawn|morning|easter|resurrection|sunrise|beginning|creation|new heavens|rejoice/, "dawn"],
  [/desert|wilderness|famine|thirst|manna/, "desert"],
  [/evening|dusk|emmaus|exile|lament|grief|death|burial|cross|crucif|mourn|weep/, "dusk"],
  [/temple|glory|praise|heaven|throne|worship|psalm|blessing|pentecost/, "gold"],
];

const PROP_RULES: Rule<PropId>[] = [
  [/\bark\b|noah/, "ark"],
  [/rainbow/, "rainbow"],
  [/commandment|sinai|\blaw\b|covenant at/, "tablets"],
  [/staff|moses|rod\b/, "staff"],
  [/harp|psalm|music|song|singers|sing\b|lament/, "harp"],
  [/sling|goliath|giant/, "sling"],
  [/\bboat\b|galilee|storm|shipwreck|jonah|sail/, "boat"],
  [/crucif|\bcross\b/, "cross"],
  [/\bcrown\b|\bking\b|queen|coronat|anointed king/, "crown"],
  [/\bstar\b|magi|wise travel|stars/, "star"],
  [/manger|born in|birth of jesus|bethlehem/, "manger"],
  [/burning|\bfire\b|furnace|carmel|coal|flame/, "fire"],
  [/scroll|scripture|\bread\b|letter|epistle|reads the law|\bbook\b|writing/, "scroll"],
  [/bread|loaves|manna|feed|supper|meal|banquet|hungry|food|quail/, "bread"],
  [/\bwell\b|water|spring|thirst|rock/, "well"],
  [/\btree\b|\bfig\b|\bvine\b|garden|seed|mustard|lilies|olive/, "tree"],
  [/\bwall\b|jericho|nehemiah|fortress|tower|babel/, "wall"],
  [/\blamp\b|\blight\b|candle|bridesmaid|virgin|dedicat/, "lamp"],
  [/\bcup\b|\bwine\b|cana|wedding|wineskin|chalice/, "cup"],
  [/\bnet\b|catch of fish|fishermen/, "net"],
  [/sword|spear|army|\bwar\b|siege/, "sword"],
  [/ladder|stairway/, "ladder"],
  [/cloud|glory|pillar/, "cloud"],
  [/chariot|horse/, "chariot"],
  [/throne|revelation|heaven/, "throne"],
  [/\blove\b|compassion|mercy|kindness|forgive/, "heart"],
  [/coin|money|silver|talent|denarius|\btax|wages|\bgold\b/, "coin"],
  [/stone|ebenezer|tomb|altar of/, "stone"],
  [/altar|offering|sacrifice|atonement|tabernacle|temple/, "altar"],
  [/\btent\b|tabernacle|wilderness|nomad/, "tent"],
  [/\bdove\b|spirit|baptis|peace|pentecost/, "dove"],
  [/sheep|lamb|shepherd|flock/, "sheep"],
  [/\blion\b|daniel|samson/, "lion"],
  [/\bfish\b|whale|jonah|catch/, "fish"],
  [/donkey|triumphal|balaam/, "donkey"],
  [/camel|caravan|abraham|rebekah|magi/, "camel"],
  [/serpent|snake|eden|bronze/, "serpent"],
  [/raven|elijah/, "raven"],
  [/golden calf|\bcalf\b|\bbull\b|idol/, "bull"],
  [/wheat|harvest|sower|grain|\bruth\b|weeds|vineyard|barley/, "wheat"],
  [/\bjar\b|\boil\b|potter|clay|widow's/, "jar"],
];

const FX_RULES: Rule<Fx>[] = [
  [/storm|flood|rain|tempest|plague/, "rain"],
  [/lightning|thunder|storm/, "flash"],
  [/fire|furnace|burning|coal|flame|carmel/, "embers"],
  [/angel|glory|wonder|miracle|star|light|heaven|hope|resurrection|healed|healing/, "sparkles"],
  [/wind|spirit|pentecost|breath|whirlwind/, "wind"],
  [/earthquake|walls fall|shake|jericho/, "shake"],
  [/praise|worship|dawn|sunrise|creation|gold|new covenant|blessing/, "rays"],
];

const FIG_RULES: Rule<FigKind>[] = [
  [/\bjesus\b|christ\b|\blamb of god\b|teacher|jesus'/, "jesus"],
  [/angel|gabriel|raphael|vision of/, "angel"],
  [/\bking\b|pharaoh|herod|saul\b|solomon|nebuchadnezzar|jehu|joash|hezekiah|josiah|crown|uzziah/, "king"],
  [/shepherd|david\b|sheep|flock/, "shepherd"],
  [/child|\bboy\b|baby|samuel|isaac|children|infant|young|nephew|timothy|ishmael/, "child"],
  [/woman|\bmary\b|\bruth\b|esther|hannah|sarah|rebekah|hagar|lydia|widow|elizabeth|deborah|rahab|miriam|queen|mother|sisters|susanna|judith|priscilla|dorcas|\banna\b|abigail|michal|rachel|leah|naomi|jezebel|sapphira|tamar/, "woman"],
  [/battle|army|soldier|giant|centurion|goliath|spies|siege|sword|warrior|samson|gideon|jonathan|joshua|caleb|jephthah/, "warrior"],
  [/prophet|elijah|elisha|isaiah|jeremiah|ezekiel|daniel|moses|john the baptist|amos|hosea|micah|jonah|ezra|nehemiah|aaron/, "prophet"],
];

function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

function first<T>(text: string, rules: Rule<T>[]): T | undefined {
  return rules.find(([pattern]) => pattern.test(text))?.[1];
}

function all<T>(text: string, rules: Rule<T>[], max: number): T[] {
  const out: T[] = [];
  for (const [pattern, value] of rules) {
    if (pattern.test(text) && !out.includes(value)) out.push(value);
    if (out.length >= max) break;
  }
  return out;
}

/** Hand-tuned scenes for the best-known stories; everything else is derived from its text. */
const OVERRIDES: Record<string, Partial<SceneSpec>> = {
  "noah-builds-the-ark": { sky: "dawn", land: "field", props: ["ark", "tree", "dove"] },
  "the-flood": { sky: "storm", land: "sea", props: ["ark", "dove"], fx: ["rain", "flash"] },
  "the-rainbow-promise": { sky: "day", land: "sea", props: ["rainbow", "ark", "dove"], fx: ["sparkles"] },
  "the-tower-of-babel": { sky: "day", land: "city", props: ["wall", "cloud"] },
  "the-burning-bush": { sky: "desert", land: "wilderness", props: ["fire", "staff", "sheep"], fx: ["embers"] },
  "crossing-the-red-sea": { sky: "dusk", land: "sea", props: ["cloud", "chariot", "staff"], fx: ["wind"] },
  "the-ten-commandments": { sky: "gold", land: "mountain", props: ["tablets", "cloud"], fx: ["flash"] },
  "the-golden-calf": { sky: "desert", land: "wilderness", props: ["bull", "tablets"] },
  "the-walls-of-jericho": { sky: "day", land: "city", props: ["wall", "sword"], fx: ["shake"] },
  "the-fiery-furnace": { sky: "fire", land: "palace", props: ["fire", "crown"], fx: ["embers", "sparkles"] },
  "the-lions-den": { sky: "night", land: "prison", props: ["lion", "star"], fx: ["sparkles"] },
  "jonah-runs-away": { sky: "storm", land: "sea", props: ["boat", "fish"], fx: ["rain"] },
  "the-birth-of-jesus": { sky: "night", land: "village", props: ["manger", "star", "sheep"], fx: ["sparkles"] },
  "the-magi-follow-the-star": { sky: "night", land: "desert", props: ["star", "camel", "crown"] },
  "the-baptism-of-jesus": { sky: "gold", land: "river", props: ["dove", "cloud"], fx: ["rays"] },
  "the-wedding-at-cana": { sky: "dusk", land: "village", props: ["jar", "cup"] },
  "feeding-the-five-thousand": { sky: "day", land: "field", props: ["bread", "fish"] },
  "jesus-walks-on-water": { sky: "night", land: "sea", props: ["boat", "star"], fx: ["wind"] },
  "the-crucifixion": { sky: "dusk", land: "mountain", props: ["cross", "stone"] },
  "the-first-easter": { sky: "dawn", land: "tomb", props: ["stone", "lamp"], fx: ["rays", "sparkles"] },
  "pentecost": { sky: "gold", land: "village", props: ["fire", "dove"], fx: ["wind", "sparkles"] },
  "saul-meets-jesus": { sky: "gold", land: "desert", props: ["cloud", "donkey"], fx: ["rays"] },
  "the-world-god-made": { sky: "dawn", land: "garden", props: ["tree", "dove", "fish"], fx: ["rays", "sparkles"] },
  "david-and-goliath": { sky: "day", land: "field", props: ["sling", "sword"] },
  "the-good-shepherd": { sky: "gold", land: "field", props: ["sheep", "staff"] },
  "the-prodigal-son": { sky: "dusk", land: "village", props: ["heart", "bull"] },
  "the-good-neighbour": { sky: "day", land: "desert", props: ["donkey", "heart"] },
  "jacobs-ladder": { sky: "night", land: "mountain", props: ["ladder", "stone", "star"], fx: ["sparkles"] },
  "elijah-on-mount-carmel": { sky: "fire", land: "mountain", props: ["fire", "altar", "raven"], fx: ["embers"] },
  "elijah-is-taken-up": { sky: "dusk", land: "desert", props: ["chariot", "fire"], fx: ["wind", "embers"] },
  "the-valley-of-dry-bones": { sky: "dusk", land: "wilderness", props: ["stone", "dove"], fx: ["wind"] },
  "the-bronze-serpent": { sky: "desert", land: "wilderness", props: ["serpent", "staff"], fx: ["sparkles"] },
  "balaams-donkey": { sky: "day", land: "wilderness", props: ["donkey", "sword"] },
  "aarons-staff-blossoms": { sky: "dawn", land: "temple", props: ["staff", "altar"], fx: ["sparkles"] },
  "the-floating-axe-head": { sky: "day", land: "river", props: ["fish", "tree"] },
  "psalm-23-shepherd": { sky: "gold", land: "field", props: ["sheep", "staff", "well"] },
  "psalm-46-be-still": { sky: "storm", land: "mountain", props: ["cloud", "dove"], fx: ["rain"] },
  "the-shadow-goes-back": { sky: "gold", land: "palace", props: ["star", "lamp"], fx: ["rays"] },
  "the-sower": { sky: "day", land: "field", props: ["wheat", "tree", "raven"] },
  "the-lost-sheep": { sky: "dusk", land: "mountain", props: ["sheep", "staff"] },
  "the-ten-bridesmaids": { sky: "night", land: "village", props: ["lamp", "star"] },
  "the-talents": { sky: "day", land: "village", props: ["coin", "jar"] },
  "zacchaeus-climbs-a-tree": { sky: "day", land: "city", props: ["tree", "coin"] },
  "the-wise-and-foolish-builders": { sky: "storm", land: "field", props: ["stone", "wall"], fx: ["rain"] },
  "consider-the-lilies": { sky: "day", land: "garden", props: ["tree", "dove", "raven"] },
  "the-shipwreck": { sky: "storm", land: "sea", props: ["boat", "serpent"], fx: ["rain", "flash"] },
  "the-philippian-jailer": { sky: "night", land: "prison", props: ["lamp", "harp"], fx: ["shake"] },
  "john-sees-jesus": { sky: "gold", land: "sea", props: ["lamp", "throne", "star"], fx: ["rays"] },
};

export function sceneSpecFor(input: SceneInput): SceneSpec {
  const text = `${input.title} ${input.summary} ${input.scripture}`.toLowerCase();
  const titleText = `${input.title}`.toLowerCase();
  const h = hash(input.slug);

  let land = first(titleText, LAND_RULES) ?? first(text, LAND_RULES);
  land ??= (["village", "field", "garden", "mountain"] as const)[h % 4];
  const sky = first(titleText, SKY_RULES) ?? first(text, SKY_RULES) ?? "day";
  const props = all(`${titleText} ${titleText} ${text}`, PROP_RULES, 3);
  if (props.length === 0) props.push(land === "temple" ? "altar" : "star");
  const kinds = all(text, FIG_RULES, 3);
  if (kinds.length === 0) kinds.push("man");
  if (kinds.length === 1 && h % 2 === 0) kinds.push("child");

  const xs = kinds.length === 1 ? [46 + (h % 9)] : kinds.length === 2 ? [32, 60] : [22, 48, 74];
  const figs = kinds.map((kind, i): [FigKind, number] => [kind, xs[i]]);
  const fx = all(text, FX_RULES, 2);

  const base: SceneSpec = { sky, land, hue: (h % 37) - 18, figs, props, fx };
  const override = OVERRIDES[input.slug];
  return override ? { ...base, ...override } : base;
}

export function sceneSignature(spec: SceneSpec): string {
  return `${spec.sky}-${spec.land}-${spec.figs.map(([k]) => k).join("+")}-${spec.props.join("+")}`;
}
