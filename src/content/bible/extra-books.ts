import manifest from "./generated-manifest.json";
import type { BibleBook } from "./books";

// DRAFT intros: need theological and safeguarding review per tradition before public release.
type ExtraSeed = readonly [
  code: string,
  slug: string,
  name: string,
  shortName: string,
  intro: string,
  context: string,
  contentNote?: string,
];

const EXTRA_SEEDS: readonly ExtraSeed[] = [
  ["TOB", "tobit", "Tobit", "Tob", "A faithful family, a loyal dog, and an angel who helps.", "Tobit follows a devout exile and his son Tobias, with the angel Raphael guiding them. It celebrates prayer, kindness to the poor, family faithfulness, and God's care. Catholic and Orthodox Bibles include it; many Protestants read it as helpful but not Scripture.", "Includes blindness, a demon story, and a marriage plot."],
  ["JDT", "judith", "Judith", "Jdt", "A brave woman trusts God when her town is in danger.", "Judith tells how a widow's courage and faith save her people from an invading army. It is a story of trust and prayer in a time of fear. Catholic and Orthodox Bibles include it.", "Includes war and a beheading."],
  ["ESG", "esther-greek", "Esther (Greek)", "Esth (Gk)", "Esther's story with her prayers added.", "The longer Greek Esther includes prayers and royal letters that name God, which the Hebrew version leaves unsaid. It sits within Esther in Catholic and Orthodox Bibles.", "Includes a threat of genocide."],
  ["WIS", "wisdom-of-solomon", "Wisdom of Solomon", "Wis", "A poem that says wisdom is a gift from God.", "Wisdom praises God's wisdom, comforts the righteous who suffer, and retells the exodus. Catholic and Orthodox Bibles include it; Anglicans read it for example of life."],
  ["SIR", "sirach", "Sirach", "Sir", "Wise advice for everyday life, from a wise teacher.", "Sirach, also called Ecclesiasticus, collects teaching on friendship, speech, work, family, and reverence for God. It is read in Catholic, Orthodox, and Anglican traditions.", "Some sayings reflect ancient views on family and gender."],
  ["BAR", "baruch", "Baruch", "Bar", "A prayer for a people far from home.", "Baruch contains a confession of sin, a poem praising wisdom, and words of hope for exiles.", "Includes exile and judgement."],
  ["EPJ", "letter-of-jeremiah", "Letter of Jeremiah", "Ep Jer", "A letter warning against statues that cannot help.", "This short letter mocks idols and urges exiles in Babylon to worship the living God."],
  ["SUS", "susanna", "Susanna", "Sus", "Truth wins when a young Daniel speaks up.", "Susanna tells how two elders falsely accuse a faithful woman and Daniel exposes them. It is part of Greek Daniel.", "Includes a threat of sexual harm and a false accusation."],
  ["BEL", "bel-and-the-dragon", "Bel and the Dragon", "Bel", "Daniel shows that idols are not alive.", "Two short stories where Daniel uncovers a false idol and defeats a dragon-worshipping cult. Part of Greek Daniel.", "Includes violence."],
  ["PRA", "prayer-of-azariah", "Prayer of Azariah", "Pr Azar", "A prayer and song from inside the fiery furnace.", "Azariah's prayer and the song of the three young men are inserted into Daniel 3 in Catholic, Orthodox, and Anglican Bibles."],
  ["1MA", "1-maccabees", "1 Maccabees", "1 Macc", "A family stands up for their faith.", "1 Maccabees tells of the Jewish revolt against Greek rule and the rededication of the temple, remembered at Hanukkah.", "Includes war and persecution."],
  ["2MA", "2-maccabees", "2 Maccabees", "2 Macc", "People stay faithful even when it is very hard.", "2 Maccabees retells part of the revolt with stories of martyrdom and hope in resurrection.", "Includes torture and martyrdom."],
  ["3MA", "3-maccabees", "3 Maccabees", "3 Macc", "God rescues his people in Egypt.", "3 Maccabees describes a threat to Jews in Egypt and God's deliverance. It is in some Orthodox Bibles.", "Includes persecution."],
  ["4MA", "4-maccabees", "4 Maccabees", "4 Macc", "A reflection on courage and reason.", "4 Maccabees is a philosophical sermon on martyrs' endurance, placed as an appendix in some Orthodox Bibles.", "Includes torture and martyrdom."],
  ["1ES", "1-esdras", "1 Esdras", "1 Esd", "The temple is rebuilt, and truth wins.", "1 Esdras retells the return from exile and the rebuilding of the temple, including a contest about what is strongest.", "Includes war."],
  ["4ES", "2-esdras", "2 Esdras", "2 Esd", "Big questions about suffering and hope.", "2 Esdras records visions and questions about God's justice after Jerusalem's fall. It is included in the Anglican Apocrypha.", "Includes intense visions."],
  ["PRM", "prayer-of-manasseh", "Prayer of Manasseh", "Pr Man", "A king says sorry to God.", "A short prayer of repentance attributed to King Manasseh, read in Orthodox and Anglican traditions."],
  ["DNG", "daniel-greek", "Daniel (Greek)", "Dan (Gk)", "Daniel's story as the Greek Bible tells it.", "The Greek version of Daniel is longer than the Hebrew, with added prayers and stories.", "Includes fiery furnaces, lions, and visions."],
  ["EZR", "ezra-nehemiah", "Ezra-Nehemiah", "Ezra-Neh", "God brings his people home and they rebuild.", "In the Septuagint, Ezra and Nehemiah form one book telling the return from exile, the new temple, and the rebuilt wall.", "Includes opposition and conflict."],
];

function chapterCount(slug: string): number {
  let max = 0;
  for (const translation of Object.values(manifest.translations)) {
    const book = (translation.books as { slug: string; chapters: number; chapterNumbers?: number[] }[]).find(
      (item) => item.slug === slug,
    );
    if (book) max = Math.max(max, book.chapterNumbers?.at(-1) ?? book.chapters);
  }
  return max;
}

export const EXTRA_BOOKS: readonly BibleBook[] = EXTRA_SEEDS.map(
  ([code, slug, name, shortName, intro, context, contentNote], index) => ({
    code,
    slug,
    name,
    shortName,
    testament: "old",
    section: "Deuterocanon",
    chapters: chapterCount(slug),
    order: 67 + index,
    intro,
    context,
    ...(contentNote ? { contentNote } : {}),
  }),
);
