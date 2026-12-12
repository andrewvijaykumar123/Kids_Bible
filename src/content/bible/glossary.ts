export interface GlossaryEntry {
  id: string;
  term: string;
  aliases?: readonly string[];
  definition: string;
  little: string;
}

export const BIBLE_GLOSSARY: readonly GlossaryEntry[] = [
  { id: "yahweh", term: "Yahweh", definition: "God's personal name revealed in the Old Testament. It reminds us that God is near and knows his people by name.", little: "God's special name." },
  { id: "covenant", term: "covenant", definition: "A serious, lasting promise relationship between God and people.", little: "A special promise." },
  { id: "altar", term: "altar", definition: "A raised place where people brought offerings to God.", little: "A place for giving gifts to God." },
  { id: "offering", term: "offering", definition: "A gift given to God as part of worship.", little: "A gift for God." },
  { id: "sacrifice", term: "sacrifice", definition: "Something valuable given to God in worship, often an animal in Israel's ancient system.", little: "Giving something special to God." },
  { id: "tabernacle", term: "tabernacle", definition: "The moveable tent where God met with Israel during their journey.", little: "God's special tent." },
  { id: "ark-of-covenant", term: "ark of the covenant", definition: "The sacred chest that represented God's covenant presence with Israel.", little: "God's special promise box." },
  { id: "prophet", term: "prophet", aliases: ["prophets"], definition: "A person God calls to speak his message to people.", little: "Someone who speaks for God." },
  { id: "priest", term: "priest", aliases: ["priests"], definition: "A person set apart to lead worship and care for God's house.", little: "Someone who helps people worship God." },
  { id: "temple", term: "temple", definition: "The house of worship in Jerusalem, especially the building Solomon built.", little: "God's big house in Jerusalem." },
  { id: "synagogue", term: "synagogue", aliases: ["synagogues"], definition: "A local Jewish place for prayer, reading Scripture, and community.", little: "A place where Jewish people meet and pray." },
  { id: "sabbath", term: "Sabbath", definition: "The weekly day of rest and worship, set apart by God.", little: "God's special rest day." },
  { id: "passover", term: "Passover", definition: "The festival remembering how God rescued Israel from slavery in Egypt.", little: "The rescue celebration." },
  { id: "messiah", term: "Messiah", definition: "The promised anointed king God would send. Christians believe Jesus is the Messiah.", little: "The promised King." },
  { id: "christ", term: "Christ", definition: "A title meaning 'anointed one', the same idea as Messiah.", little: "Another name for the promised King." },
  { id: "disciple", term: "disciple", aliases: ["disciples"], definition: "A learner who follows and learns from a teacher. Jesus' disciples followed him.", little: "A follower and learner." },
  { id: "apostle", term: "apostle", aliases: ["apostles"], definition: "A messenger sent with authority, especially one sent by Jesus.", little: "A special messenger." },
  { id: "gospel", term: "gospel", definition: "Good news, especially the good news about Jesus.", little: "Good news." },
  { id: "gentile", term: "Gentile", aliases: ["Gentiles"], definition: "A person who is not Jewish.", little: "Someone who is not Jewish." },
  { id: "sin", term: "sin", definition: "Choosing against God and against what is good.", little: "Doing wrong." },
  { id: "repentance", term: "repentance", definition: "Turning away from wrong and turning back toward God.", little: "Turning around to follow God." },
  { id: "grace", term: "grace", definition: "God's free gift of love and mercy that we do not earn.", little: "God's free gift of love." },
  { id: "mercy", term: "mercy", definition: "Compassion that does not give someone the punishment they deserve.", little: "Kindness when someone needs help." },
  { id: "righteousness", term: "righteousness", definition: "Living in a right way with God and with others.", little: "Doing what is right." },
  { id: "holy", term: "holy", definition: "Set apart for God, pure, and worthy of reverence.", little: "Special and set apart for God." },
  { id: "glory", term: "glory", definition: "The greatness, beauty, and worth of God.", little: "How great and wonderful God is." },
  { id: "kingdom", term: "kingdom", definition: "The rule and reign of God.", little: "God's rule." },
  { id: "faith", term: "faith", definition: "Trust in God that shapes how we live.", little: "Trusting God." },
  { id: "resurrection", term: "resurrection", definition: "Rising from death to life. Christians celebrate Jesus' resurrection.", little: "Coming back to life." },
  { id: "redemption", term: "redemption", definition: "Being rescued and set free at a cost.", little: "Being rescued." },
  { id: "idol", term: "idol", aliases: ["idols"], definition: "A false god or anything treated as more important than God.", little: "A pretend god." },
  { id: "exile", term: "exile", definition: "Being forced to live away from your home and land.", little: "Living far from home." },
  { id: "remnant", term: "remnant", definition: "A small group left after a disaster, often the faithful few.", little: "A small group that is left." },
  { id: "parable", term: "parable", aliases: ["parables"], definition: "A story with a deeper meaning about God and life.", little: "A story with a hidden meaning." },
  { id: "pharisee", term: "Pharisee", aliases: ["Pharisees"], definition: "A Jewish teacher group known for careful attention to the law.", little: "A group of Jewish teachers." },
  { id: "sadducee", term: "Sadducee", aliases: ["Sadducees"], definition: "A Jewish priestly group in Jesus' time.", little: "A group of Jewish leaders." },
  { id: "scribe", term: "scribe", aliases: ["scribes"], definition: "A person who copied, studied, and taught Scripture.", little: "Someone who copied God's words." },
  { id: "centurion", term: "centurion", aliases: ["centurions"], definition: "A Roman officer in charge of about one hundred soldiers.", little: "A Roman army leader." },
  { id: "denarius", term: "denarius", aliases: ["denarii"], definition: "A Roman coin worth about one day's wage.", little: "A coin for a day's work." },
  { id: "talent", term: "talent", aliases: ["talents"], definition: "A very large amount of money in Jesus' time, not a natural ability.", little: "A lot of money." },
  { id: "son-of-god", term: "Son of God", definition: "A title for Jesus showing his unique relationship with God the Father.", little: "A special name for Jesus." },
  { id: "holy-spirit", term: "Holy Spirit", definition: "God's Spirit, present and at work in people and the church.", little: "God's Spirit with us." },
  { id: "promised-land", term: "Promised Land", definition: "The land God promised to Abraham's family and gave to Israel.", little: "The land God promised his people." },
  { id: "ten-commandments", term: "Ten Commandments", definition: "The ten core commands God gave Israel at Sinai.", little: "God's ten rules for his people." },
  { id: "psalm", term: "psalm", aliases: ["psalms"], definition: "A song or prayer used in worship.", little: "A song or prayer to God." },
  { id: "lament", term: "lament", definition: "Honest sorrow spoken to God, often asking for help.", little: "Telling God about deep sadness." },
  { id: "blessing", term: "blessing", aliases: ["blessings"], definition: "Good that God gives, or words that ask God's good to rest on someone.", little: "Something good from God." },
  { id: "amen", term: "Amen", definition: "A word meaning 'yes', 'surely', or 'let it be so'.", little: "Yes, let it be so." },
];

const glossaryByTerm = new Map<string, GlossaryEntry>();
for (const entry of BIBLE_GLOSSARY) {
  glossaryByTerm.set(entry.term.toLowerCase(), entry);
  for (const alias of entry.aliases ?? []) glossaryByTerm.set(alias.toLowerCase(), entry);
}

export function getGlossaryEntry(value: string): GlossaryEntry | undefined {
  return glossaryByTerm.get(value.toLowerCase());
}

export const GLOSSARY_TERMS = [...glossaryByTerm.keys()].sort(
  (a, b) => b.length - a.length,
);

const escapedTerms = GLOSSARY_TERMS.map((term) =>
  term.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"),
);

export const GLOSSARY_PATTERN = new RegExp(`\\b(${escapedTerms.join("|")})\\b`, "giu");
