import { EXTRA_BOOKS } from "./extra-books";

export type BibleTestament = "old" | "new";

export type BibleSection =
  | "Law"
  | "History"
  | "Wisdom"
  | "Prophets"
  | "Gospels"
  | "Church"
  | "Letters"
  | "Vision"
  | "Deuterocanon";

export interface BibleBook {
  code: string;
  slug: string;
  name: string;
  shortName: string;
  testament: BibleTestament;
  section: BibleSection;
  chapters: number;
  order: number;
  /** Simple, concrete orientation for younger readers and co-reading adults. */
  intro: string;
  /** Fuller historical and canonical orientation for older readers. */
  context: string;
  /** Shown to everyone when a book contains material that needs adult care. */
  contentNote?: string;
}

type BookSeed = readonly [
  code: string,
  slug: string,
  name: string,
  shortName: string,
  testament: BibleTestament,
  section: BibleSection,
  chapters: number,
  intro: string,
  context: string,
  contentNote?: string,
];

const BOOK_SEEDS: readonly BookSeed[] = [
  ["GEN", "genesis", "Genesis", "Gen", "old", "Law", 50, "God makes the world, and a family begins.", "Genesis tells how God creates, how people turn away, and how God begins a rescue plan through Abraham's family.", "Includes jealousy, violence, and adult relationships."],
  ["EXO", "exodus", "Exodus", "Exod", "old", "Law", 40, "God hears his people and sets them free.", "Exodus follows Israel from slavery in Egypt to freedom, covenant at Sinai, and God's presence with them.", "Includes slavery, plagues, war, and judgement."],
  ["LEV", "leviticus", "Leviticus", "Lev", "old", "Law", 27, "God teaches his people how to live close to him.", "Leviticus gives Israel's worship and holiness instructions, showing how a holy God can live among an imperfect people.", "Includes sacrifice, laws about bodies, and capital punishment."],
  ["NUM", "numbers", "Numbers", "Num", "old", "Law", 36, "God leads his people through the desert.", "Numbers records Israel's wilderness journey, their fear and failure, and God's patient faithfulness.", "Includes war, judgement, and adult laws."],
  ["DEU", "deuteronomy", "Deuteronomy", "Deut", "old", "Law", 34, "Moses reminds the people to love and obey God.", "Deuteronomy is Moses' final teaching: remember God's faithfulness, choose covenant life, and pass faith to the next generation.", "Includes laws about war, slavery, and family life."],
  ["JOS", "joshua", "Joshua", "Josh", "old", "History", 24, "God brings his people into the promised land.", "Joshua describes Israel's entry into Canaan, the fall of Jericho, and the challenges of living faithfully in a new land.", "Includes war and the destruction of cities."],
  ["JDG", "judges", "Judges", "Judg", "old", "History", 21, "God keeps rescuing his people when they turn back.", "Judges shows a cycle of rebellion, rescue, and failure, and the danger of everyone doing what seems right to them.", "Includes war, betrayal, sexual violence, and murder."],
  ["RUT", "ruth", "Ruth", "Ruth", "old", "History", 4, "A loyal friend finds a new family.", "Ruth is a quiet story of loyalty, grief, welcome, and God working through ordinary kindness."],
  ["1SA", "1-samuel", "1 Samuel", "1 Sam", "old", "History", 31, "God calls a shepherd boy and a faithful prophet.", "1 Samuel moves from the last judges to Israel's first kings, tracing Saul's rise and David's calling.", "Includes war, jealousy, and violence."],
  ["2SA", "2-samuel", "2 Samuel", "2 Sam", "old", "History", 24, "David learns that being king does not make him wise.", "2 Samuel follows David's reign, including his faith, his family's conflict, and the consequences of his choices.", "Includes adultery, murder, and family violence."],
  ["1KI", "1-kings", "1 Kings", "1 Kgs", "old", "History", 22, "A wise king, a divided nation, and a faithful prophet.", "1 Kings follows Solomon, the split kingdom, and Elijah's witness that God is Lord.", "Includes war, idolatry, and violence."],
  ["2KI", "2-kings", "2 Kings", "2 Kgs", "old", "History", 25, "God keeps speaking while kingdoms fall.", "2 Kings follows Israel and Judah through kings, exile, and the fall of Jerusalem.", "Includes war, siege, and graphic violence."],
  ["1CH", "1-chronicles", "1 Chronicles", "1 Chr", "old", "History", 29, "A family history with worship at the centre.", "1 Chronicles retells Israel's story for a returning people, emphasising David, worship, and God's covenant.", "Includes war and long genealogies."],
  ["2CH", "2-chronicles", "2 Chronicles", "2 Chr", "old", "History", 36, "A temple, a nation, and a call to return.", "2 Chronicles covers Solomon's temple through the exile, ending with hope for restoration.", "Includes war, idolatry, and judgement."],
  ["EZR", "ezra", "Ezra", "Ezra", "old", "History", 10, "God brings his people home.", "Ezra tells of the return from exile, rebuilding the temple, and the community learning to obey God again.", "Includes divorce and exclusion in a post-exile setting."],
  ["NEH", "nehemiah", "Nehemiah", "Neh", "old", "History", 13, "A broken wall is rebuilt with courage.", "Nehemiah shows prayerful leadership, community work, and covenant renewal after exile.", "Includes opposition, threats, and conflict."],
  ["EST", "esther", "Esther", "Esth", "old", "History", 10, "A brave woman speaks up to save her people.", "Esther is a story of hidden providence, courage, and solidarity in the face of a threat.", "Includes execution and a threat of genocide."],
  ["JOB", "job", "Job", "Job", "old", "Wisdom", 42, "A good man asks hard questions in deep loss.", "Job explores suffering, friendship, lament, and God's answer from the whirlwind.", "Includes intense grief, illness, and loss."],
  ["PSA", "psalms", "Psalms", "Ps", "old", "Wisdom", 150, "Songs for every feeling, from joy to deep sadness.", "Psalms gives words for praise, fear, anger, grief, and trust, teaching us to bring every emotion to God.", "Includes war, rage, and lament language."],
  ["PRO", "proverbs", "Proverbs", "Prov", "old", "Wisdom", 31, "Wisdom for everyday choices.", "Proverbs gathers practical wisdom about speech, friendship, money, work, and the fear of the Lord.", "Some sayings describe adult relationships and violence."],
  ["ECC", "ecclesiastes", "Ecclesiastes", "Eccl", "old", "Wisdom", 12, "What makes life worth living?", "Ecclesiastes faces life's fleetingness honestly and teaches us to receive God's gifts with gratitude."],
  ["SOL", "song-of-solomon", "Song of Solomon", "Song", "old", "Wisdom", 8, "A poem about love and delight.", "Song of Solomon is ancient love poetry celebrating tenderness and desire.", "Romantic and sensual poetry; best shared with older readers."],
  ["ISA", "isaiah", "Isaiah", "Isa", "old", "Prophets", 66, "God's judgement and deep comfort for his people.", "Isaiah calls people to trust God, warns of judgement, and promises comfort, a servant, and new creation.", "Includes war, judgement, and graphic images."],
  ["JER", "jeremiah", "Jeremiah", "Jer", "old", "Prophets", 52, "God keeps calling a stubborn people home.", "Jeremiah weeps with a nation facing exile and invites them to know God's new covenant.", "Includes violence, siege, and judgement."],
  ["LAM", "lamentations", "Lamentations", "Lam", "old", "Prophets", 5, "Honest lament when the city has fallen.", "Lamentations gives words to grief after Jerusalem's destruction while holding on to God's mercy.", "Includes graphic suffering and hunger."],
  ["EZE", "ezekiel", "Ezekiel", "Ezek", "old", "Prophets", 48, "God's glory, judgement, and promise of new life.", "Ezekiel uses visions and signs to speak of exile, responsibility, restoration, and a new heart.", "Includes intense judgement and adult imagery."],
  ["DAN", "daniel", "Daniel", "Dan", "old", "Prophets", 12, "Courage for faithful people in a foreign land.", "Daniel tells of faith under pressure, strange visions, and God's rule over nations.", "Includes fiery furnaces, lions, and apocalyptic visions."],
  ["HOS", "hosea", "Hosea", "Hos", "old", "Prophets", 14, "God's love keeps calling an unfaithful people.", "Hosea uses a painful marriage story to show God's grief and faithful love.", "Includes adult relationship imagery."],
  ["JOE", "joel", "Joel", "Joel", "old", "Prophets", 3, "A call to return to God with all your heart.", "Joel describes locusts and God's Spirit, calling people to repentance and hope.", "Includes war and judgement imagery."],
  ["AMO", "amos", "Amos", "Amos", "old", "Prophets", 9, "God cares about justice, not just worship.", "Amos confronts exploitation and empty religion, calling Israel to let justice flow.", "Includes judgement and violence."],
  ["OBA", "obadiah", "Obadiah", "Obad", "old", "Prophets", 1, "A warning to Edom and hope for God's people.", "Obadiah is a short vision of judgement on Edom and restoration for Zion.", "Includes judgement and violence."],
  ["JON", "jonah", "Jonah", "Jonah", "old", "Prophets", 4, "A reluctant prophet learns about mercy.", "Jonah follows a prophet who runs from God, and reveals God's concern for a city he would rather condemn."],
  ["MIC", "micah", "Micah", "Mic", "old", "Prophets", 7, "God asks for justice, mercy, and humble walking.", "Micah denounces corrupt leaders and promises a shepherd from Bethlehem.", "Includes judgement and war."],
  ["NAH", "nahum", "Nahum", "Nah", "old", "Prophets", 3, "God will not ignore cruelty forever.", "Nahum announces the fall of Nineveh, holding together God's justice and his care for the oppressed.", "Includes graphic war and judgement."],
  ["HAB", "habakkuk", "Habakkuk", "Hab", "old", "Prophets", 3, "When God seems silent, faith still speaks.", "Habakkuk argues with God about violence and waits for a vision: the righteous will live by faith.", "Includes violence and judgement."],
  ["ZEP", "zephaniah", "Zephaniah", "Zeph", "old", "Prophets", 3, "A hidden remnant and a singing God.", "Zephaniah warns of judgement and ends with God rejoicing over a restored people.", "Includes judgement and war."],
  ["HAG", "haggai", "Haggai", "Hag", "old", "Prophets", 2, "Rebuild the house of God.", "Haggai calls a returned people to put God's temple and priorities first."],
  ["ZEC", "zechariah", "Zechariah", "Zech", "old", "Prophets", 14, "Visions of a king who comes humbly.", "Zechariah gives visions of cleansing, leadership, and a humble king.", "Includes visions of judgement and war."],
  ["MAL", "malachi", "Malachi", "Mal", "old", "Prophets", 4, "God's messenger calls for wholehearted worship.", "Malachi confronts half-hearted worship and promises a messenger before the Lord."],
  ["MAT", "matthew", "Matthew", "Matt", "new", "Gospels", 28, "Jesus is the promised King.", "Matthew presents Jesus as Israel's Messiah and teacher, from birth to resurrection and mission.", "Includes crucifixion and violence."],
  ["MAR", "mark", "Mark", "Mark", "new", "Gospels", 16, "Jesus serves, suffers, and calls people to follow.", "Mark tells the fast-moving story of Jesus' ministry, death, and resurrection.", "Includes crucifixion and violence."],
  ["LUK", "luke", "Luke", "Luke", "new", "Gospels", 24, "Good news for the overlooked and the lost.", "Luke carefully tells Jesus' story with concern for the poor, outsiders, women, and prayer.", "Includes crucifixion and violence."],
  ["JOH", "john", "John", "John", "new", "Gospels", 21, "Jesus is the Word, the light, and the way.", "John uses signs and conversations to reveal Jesus' identity and invite belief.", "Includes crucifixion and violence."],
  ["ACT", "acts", "Acts", "Acts", "new", "Church", 28, "The Spirit sends the church into the world.", "Acts follows the gospel from Jerusalem to Rome through the Spirit's power and human courage.", "Includes persecution, riots, and execution."],
  ["ROM", "romans", "Romans", "Rom", "new", "Letters", 16, "Good news for everyone, Jew and Gentile.", "Romans explains sin, grace, faith, new life, and a community shaped by mercy."],
  ["1CO", "1-corinthians", "1 Corinthians", "1 Cor", "new", "Letters", 16, "A divided church learns to love.", "1 Corinthians answers practical questions about unity, sexuality, worship, freedom, and resurrection.", "Includes adult relationships and church discipline."],
  ["2CO", "2-corinthians", "2 Corinthians", "2 Cor", "new", "Letters", 13, "Strength in weakness, courage in ministry.", "2 Corinthians is a personal letter about comfort, generosity, and Paul's apostolic weakness."],
  ["GAL", "galatians", "Galatians", "Gal", "new", "Letters", 6, "Freedom in Christ, not performance.", "Galatians defends the gospel of grace and the freedom to live by the Spirit."],
  ["EPH", "ephesians", "Ephesians", "Eph", "new", "Letters", 6, "One new family in Christ.", "Ephesians celebrates grace, reconciliation, and a new community called to walk in love."],
  ["PHI", "philippians", "Philippians", "Phil", "new", "Letters", 4, "Joy and humility in hard circumstances.", "Philippians thanks a church for partnership and calls them to humility, joy, and peace."],
  ["COL", "colossians", "Colossians", "Col", "new", "Letters", 4, "Christ is enough.", "Colossians exalts Christ's supremacy and addresses false teaching and everyday holiness."],
  ["1TH", "1-thessalonians", "1 Thessalonians", "1 Thess", "new", "Letters", 5, "Hope and holiness while waiting for Jesus.", "1 Thessalonians encourages a young church with hope in Christ's return and love for one another."],
  ["2TH", "2-thessalonians", "2 Thessalonians", "2 Thess", "new", "Letters", 3, "Steady faith when the wait is hard.", "2 Thessalonians corrects confusion about Christ's return and calls for patient, faithful work."],
  ["1TI", "1-timothy", "1 Timothy", "1 Tim", "new", "Letters", 6, "Healthy teaching and faithful leadership.", "1 Timothy gives guidance for church leadership, sound doctrine, and caring for people.", "Includes qualifications for leaders and adult relationships."],
  ["2TI", "2-timothy", "2 Timothy", "2 Tim", "new", "Letters", 4, "Pass the faith on with courage.", "2 Timothy is Paul's final charge to Timothy: guard the gospel, endure suffering, and preach the word.", "Includes persecution and execution."],
  ["TIT", "titus", "Titus", "Titus", "new", "Letters", 3, "Grace that produces good works.", "Titus instructs church leaders and calls believers to live generously and uprightly."],
  ["PHM", "philemon", "Philemon", "Phlm", "new", "Letters", 1, "A runaway slave becomes a brother.", "Philemon is a short, personal appeal for forgiveness and a new relationship.", "Addresses slavery in the ancient world; read with context."],
  ["HEB", "hebrews", "Hebrews", "Heb", "new", "Letters", 13, "Jesus is better, and he is enough.", "Hebrews compares Jesus with Israel's priesthood and sacrifices, calling believers to hold fast."],
  ["JAM", "james", "James", "Jas", "new", "Letters", 5, "Faith that shows up in action.", "James offers practical wisdom about speech, favouritism, patience, and prayer."],
  ["1PE", "1-peter", "1 Peter", "1 Pet", "new", "Letters", 5, "Hope for exiles who suffer.", "1 Peter encourages suffering believers with identity, holiness, and living hope.", "Includes persecution and suffering."],
  ["2PE", "2-peter", "2 Peter", "2 Pet", "new", "Letters", 3, "Grow in grace; don't be fooled.", "2 Peter warns against false teaching and points to God's promise and patience."],
  ["1JO", "1-john", "1 John", "1 John", "new", "Letters", 5, "God is light, love, and life.", "1 John gives tests of genuine faith: love, truth, and obedience."],
  ["2JO", "2-john", "2 John", "2 John", "new", "Letters", 1, "Walk in truth and love.", "2 John is a short letter about truth, love, and refusing to welcome false teaching."],
  ["3JO", "3-john", "3 John", "3 John", "new", "Letters", 1, "Support those who serve the truth.", "3 John commends hospitality and warns about pride in the church."],
  ["JUD", "jude", "Jude", "Jude", "new", "Letters", 1, "Contend for the faith, held in God's keeping.", "Jude warns about false teachers and calls believers to mercy, vigilance, and hope.", "Includes vivid judgement imagery."],
  ["REV", "revelation", "Revelation", "Rev", "new", "Vision", 22, "The Lamb wins, and God makes all things new.", "Revelation uses visions to strengthen persecuted churches: Jesus is Lord, evil is judged, and new creation comes.", "Includes intense symbolism, plagues, and judgement."],
];

export const BIBLE_BOOKS: readonly BibleBook[] = BOOK_SEEDS.map(
  ([code, slug, name, shortName, testament, section, chapters, intro, context, contentNote], index) => ({
    code,
    slug,
    name,
    shortName,
    testament,
    section,
    chapters,
    order: index + 1,
    intro,
    context,
    ...(contentNote ? { contentNote } : {}),
  }),
);

export const BIBLE_SECTIONS: readonly BibleSection[] = [
  "Law",
  "History",
  "Wisdom",
  "Prophets",
  "Gospels",
  "Church",
  "Letters",
  "Vision",
];

export const TESTAMENT_LABELS: Record<BibleTestament, string> = {
  old: "Old Testament",
  new: "New Testament",
};

export const SECTION_GUIDES: Record<
  BibleSection,
  { little: string; young: string; older: string }
> = {
  Law: {
    little: "What did you notice about God and his care for his people?",
    young: "What does this show about God's character and the kind of life he invites?",
    older: "How does this passage shape covenant identity, holiness, and life with God?",
  },
  History: {
    little: "Whose choice changed what happened in this chapter?",
    young: "Where do you see God at work in the choices people made?",
    older: "What does this account reveal about power, faithfulness, and consequence?",
  },
  Wisdom: {
    little: "Which picture or word made you wonder?",
    young: "Which line could help you make a wiser choice this week?",
    older: "How does this wisdom hold honesty and reverence together?",
  },
  Prophets: {
    little: "What did God ask the people to do?",
    young: "What is God correcting, and what hope is he offering?",
    older: "How does judgement and promise meet in this text?",
  },
  Gospels: {
    little: "What did Jesus say or do in this chapter?",
    young: "What does this show us about Jesus?",
    older: "How does this scene shape our understanding of Jesus' identity and mission?",
  },
  Church: {
    little: "What good news did the followers of Jesus share?",
    young: "How did the first followers show courage and care?",
    older: "What does this reveal about the Spirit's work through a fragile community?",
  },
  Letters: {
    little: "What good thing does God invite his people to do?",
    young: "Which instruction could change how you treat someone today?",
    older: "How does grace shape the practice this letter is calling for?",
  },
  Vision: {
    little: "What big picture did God show his people?",
    young: "What hope does this give to people who are hurting?",
    older: "How does this imagery strengthen faithfulness under pressure?",
  },
  Deuterocanon: {
    little: "What good thing did the people in this story do?",
    young: "How did the people in this story trust God when it was hard?",
    older: "How does this book shape faith, prayer, and courage in your tradition?",
  },
};

export const BIBLE_STATS = {
  books: BIBLE_BOOKS.length,
  chapters: BIBLE_BOOKS.reduce((sum, book) => sum + book.chapters, 0),
} as const;

export function getBibleBook(slug: string): BibleBook | undefined {
  return BIBLE_BOOKS.find((book) => book.slug === slug) ?? EXTRA_BOOKS.find((book) => book.slug === slug);
}

export function getBibleBookByCode(code: string): BibleBook | undefined {
  return BIBLE_BOOKS.find((book) => book.code === code);
}

export function searchBibleBooks(query: string): BibleBook[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...BIBLE_BOOKS];
  return BIBLE_BOOKS.filter(
    (book) =>
      book.name.toLowerCase().includes(normalized) ||
      book.shortName.toLowerCase().includes(normalized),
  );
}
