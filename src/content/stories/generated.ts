import type { AgeId, Story, StoryQuiz, StoryVariant } from "../types";
import { stableIndex } from "@/lib/utils";
import type { StoryArt, StorySeed } from "./seed-types";

const OLD_TESTAMENT_BOOKS = new Set([
  "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges",
  "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles",
  "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Psalm", "Proverbs", "Ecclesiastes",
  "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel",
  "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk",
  "Zephaniah", "Haggai", "Zechariah", "Malachi", "Tobit", "Judith", "1 Maccabees", "2 Maccabees",
]);

const ACCENTS = ["amber", "coral", "sage", "sky", "violet", "mint"] as const;

const THEME_GUIDANCE: Record<string, string> = {
  Beginnings: "God is the source of life, order, and hope. Beginnings are held in God's care.",
  Belonging: "God's people belong to him before they prove anything. Belonging shapes how we treat one another.",
  Calling: "God's call gives direction and purpose. It usually grows through faithful, ordinary steps.",
  Compassion: "Compassion notices suffering and moves toward it with practical kindness.",
  Courage: "Courage is trusting God while taking the next faithful step, even when fear is still present.",
  Covenant: "God keeps his promises. Covenant faithfulness invites a wholehearted response.",
  Faithfulness: "Faithfulness is steady love and trust continued through difficulty and delay.",
  Forgiveness: "Forgiveness does not deny harm. It releases revenge and opens a way toward repair and peace.",
  Freedom: "God's freedom releases people from bondage for worship, responsibility, and life together.",
  Generosity: "Generosity shares what God has given, trusting that grace is enough for today.",
  Healing: "Healing is a gift of God's mercy. It invites gratitude, patience, and care for the whole person.",
  Holiness: "Holiness is belonging wholly to God and letting that belonging shape everyday choices.",
  Hope: "Hope rests in God's character and promises, even when the present is unfinished.",
  Humility: "Humility makes room for God, listens well, and receives help without pretending to be self-sufficient.",
  Identity: "Identity is received from God before it is performed for others.",
  Justice: "Justice treats people with dignity, speaks for the vulnerable, and refuses unfair advantage.",
  Kingship: "Human leadership is accountable to God. Good authority protects and serves rather than consumes.",
  Love: "God's love comes first and teaches a love that is patient, truthful, and generous.",
  Mercy: "Mercy sees need with tenderness and chooses kindness without pretending harm does not matter.",
  Mission: "God's mission sends ordinary people to carry good news across boundaries with courage and humility.",
  Peace: "Peace is more than the absence of conflict. It is God's wholeness shaping relationships and hearts.",
  Perseverance: "Faithful endurance keeps listening to God and doing the next right thing.",
  Prayer: "Prayer brings honest need, praise, grief, and hope into God's presence.",
  Promise: "God's promises are trustworthy. They give patience and courage while we wait.",
  Repentance: "Repentance turns toward God, names what is wrong, and receives a new direction.",
  Resurrection: "The resurrection declares that death and fear do not have the final word.",
  Rest: "Rest is received as a gift; it is not a reward for exhausting ourselves.",
  Renewal: "God restores what is broken and calls his people into new life.",
  Service: "Service uses strength, time, and gifts to bless others rather than to seek attention.",
  Trust: "Trust brings uncertainty to God and keeps walking with him one step at a time.",
  Waiting: "Waiting is an active place of prayer, patience, and faithful preparation.",
  Wisdom: "Wisdom listens, thinks carefully, and chooses what is faithful beyond the immediate moment.",
  Wonder: "Wonder notices the beauty, scale, and gift of God's world with gratitude.",
  Worship: "Worship gives God the central place of honour, love, and attention.",
};

const PRACTICE_SUFFIX: Record<AgeId, string> = {
  "3-5": "Invite a grownup to help you do it.",
  "6-8": "Choose one small way to begin before bedtime.",
  "9-12": "Make a simple plan and tell someone you trust.",
  "13-15": "Choose a realistic first step and notice what makes it difficult.",
  "16-18": "Build it into your week and reflect honestly on what changes.",
};

const LITTLE_GUIDANCE: Record<string, string> = {
  Beginnings: "God made the world and cares for everything in it.",
  Belonging: "God loves his people and keeps them close.",
  Calling: "God helps people know the good thing to do.",
  Compassion: "God wants us to notice people who need help.",
  Courage: "God is with us when we feel afraid.",
  Covenant: "God makes promises and keeps them.",
  Faithfulness: "God stays with us and asks us to keep trusting him.",
  Forgiveness: "God gives us a fresh start and teaches us to forgive.",
  Freedom: "God helps people who are trapped and leads them to safety.",
  Generosity: "God is kind, and we can share what we have.",
  Healing: "God cares for people who are sick or hurting.",
  Holiness: "God wants our whole hearts.",
  Hope: "We can hope because God is good.",
  Humility: "God helps us listen and ask for help.",
  Identity: "God made you and knows you.",
  Justice: "God cares about what is fair and kind.",
  Kingship: "Good leaders take care of people.",
  Love: "God loved us first, and we can share his love.",
  Mercy: "God is kind even when we make mistakes.",
  Mission: "God sends people to share good news and help others.",
  Peace: "Jesus can give our hearts peace.",
  Perseverance: "God helps us keep going when something is hard.",
  Prayer: "We can talk to God about anything.",
  Promise: "God's promises are true.",
  Repentance: "We can tell God we are sorry and start again.",
  Resurrection: "Jesus is alive, and sadness does not win.",
  Renewal: "God can make broken things new.",
  Rest: "God invites us to rest and trust him.",
  Service: "God wants us to help other people.",
  Trust: "We can trust God even when we do not know what will happen.",
  Waiting: "God is with us while we wait.",
  Wisdom: "God helps us choose what is good.",
  Wonder: "God's world is a wonderful gift.",
  Worship: "We can give God our love and praise.",
  Worry: "We can give our worries to God.",
};

const LITTLE_WORDS: Array<[RegExp, string]> = [
  [/\bcovenant\b/giu, "special promise"],
  [/\brighteousness\b/giu, "doing what is right"],
  [/\bintercedes\b/giu, "prays for us"],
  [/\bresurrection\b/giu, "Jesus being alive again"],
  [/\bexile\b/giu, "being far from home"],
  [/\brepentance\b/giu, "turning back to God"],
  [/\bdisciples\b/giu, "Jesus' friends"],
  [/\bprophecy\b/giu, "message from God"],
  [/\bdeliverance\b/giu, "rescue"],
  [/\btribulation\b/giu, "hard times"],
];

function littleText(value: string): string {
  return LITTLE_WORDS.reduce(
    (text, [pattern, replacement]) => text.replace(pattern, replacement),
    value,
  );
}

function firstSentence(value: string): string {
  const match = /^(.+?[.!?])(?:\s|$)/u.exec(value);
  return match?.[1] ?? value;
}

function secondSentence(value: string): string {
  const first = firstSentence(value);
  return value.slice(first.length).trim() || first;
}

function lowerFirst(value: string): string {
  return value.length > 0 ? `${value.charAt(0).toLowerCase()}${value.slice(1)}` : value;
}

export function testamentFor(scripture: string): Story["testament"] {
  const book = scripture.match(/^(?:\d\s+)?\p{L}+(?:\s+of\s+Solomon)?/u)?.[0] ?? scripture;
  return OLD_TESTAMENT_BOOKS.has(book) ? "Old Testament" : "New Testament";
}

export function artFor(theme: string): StoryArt {
  if (["Wonder", "Beginnings", "Renewal"].includes(theme)) return "creation";
  if (["Courage", "Kingship", "Justice"].includes(theme)) return "giant";
  if (["Peace", "Trust", "Perseverance"].includes(theme)) return "storm";
  if (["Compassion", "Mercy", "Service", "Love"].includes(theme)) return "neighbour";
  if (["Resurrection", "Hope"].includes(theme)) return "tomb";
  return "shepherd";
}

function guidanceFor(theme: string): string {
  return (
    THEME_GUIDANCE[theme] ??
    "God is present in the story, and his character gives wisdom for today."
  );
}

function quizFor(seed: StorySeed, nearby: readonly StorySeed[], ageId: AgeId): StoryQuiz {
  const alternatives = nearby
    .filter((item) => item.slug !== seed.slug)
    .slice(0, 2)
    .map((item) => item.title);
  const answer = stableIndex(`${seed.slug}:${ageId}`, alternatives.length + 1);
  const options = [...alternatives.slice(0, answer), seed.title, ...alternatives.slice(answer)];
  const explanation =
    ageId === "3-5" || ageId === "6-8"
      ? `Today's story is ${seed.title}. It helps us notice ${seed.theme.toLowerCase()} in God's care for his people.`
      : `Today's passage is ${seed.scripture}. The story of ${seed.title} calls us to consider ${seed.theme.toLowerCase()} with honesty and faith.`;
  return {
    question: "Which story are we exploring today?",
    options,
    answer,
    explanation,
  };
}

function buildVariant(
  seed: StorySeed,
  nearby: readonly StorySeed[],
  ageId: AgeId,
): StoryVariant {
  const opening = firstSentence(seed.summary);
  const significance = secondSentence(seed.summary);
  const guidance = guidanceFor(seed.theme);
  const theme = seed.theme.toLowerCase();
  const littleGuidance = littleText(LITTLE_GUIDANCE[seed.theme] ?? guidanceFor(seed.theme));

  if (ageId === "3-5") {
    return {
      title: seed.title,
      minutes: 3,
      pages: [
        `A long time ago, ${littleText(opening)} This is the story of ${seed.title}.`,
        `In this true story, ${lowerFirst(littleText(significance))} ${littleGuidance}`,
        `Try this with your grownup: ${lowerFirst(littleText(seed.practice))} ${PRACTICE_SUFFIX[ageId]} You can talk about ${theme} together. What do you think God wants us to notice today?`,
      ],
      wonder: `I wonder what you would see, hear, or feel if you were inside the story of ${seed.title}.`,
      practice: `With your grownup: ${lowerFirst(seed.practice)} ${PRACTICE_SUFFIX[ageId]}`,
      prayer: `Dear God, thank you for teaching us through ${seed.title}. Help us remember that you are close and good. Amen.`,
      quiz: quizFor(seed, nearby, ageId),
    };
  }

  if (ageId === "6-8") {
    return {
      title: seed.title,
      minutes: 4,
      pages: [
        `Picture the scene. ${opening} The Bible places this story in ${seed.scripture}, so you can go back and read it for yourself.`,
        `${significance} One truth to carry is this: ${guidance}`,
        `Your next step: ${seed.practice} ${PRACTICE_SUFFIX[ageId]} Can you think of one person who could help you take that step?`,
      ],
      wonder: `Where do you see ${theme} in ${seed.title}, and where might you need it this week?`,
      practice: `Your next step: ${seed.practice} ${PRACTICE_SUFFIX[ageId]}`,
      prayer: `God of the Bible, thank you for the account of ${seed.title}. Teach us to follow you with courage and kindness. Amen.`,
      quiz: quizFor(seed, nearby, ageId),
    };
  }

  if (ageId === "9-12") {
    return {
      title: seed.title,
      minutes: 7,
      pages: [
        `${significance} That tension sits at the centre of ${seed.title}. Read the account in ${seed.scripture} and notice the choices people make.`,
        `The story begins like this: ${opening} ${guidance}`,
        `This is not only a story to admire from a distance; it invites a response. ${seed.practice} Faith grows through concrete decisions, including the small ones others never notice.`,
        `Before you close, name one question the story leaves with you. A good question can be part of following God too.`,
      ],
      wonder: `What choice in ${seed.title} would be hardest for you, and what could that reveal about the way you follow God?`,
      practice: `Put faith into action: ${seed.practice} ${PRACTICE_SUFFIX[ageId]}`,
      prayer: `Faithful God, help us read ${seed.title} honestly. Shape our choices by your wisdom and mercy. Amen.`,
      quiz: quizFor(seed, nearby, ageId),
    };
  }

  if (ageId === "13-15") {
    return {
      title: seed.title,
      minutes: 9,
      pages: [
        `${significance} In ${seed.title}, the text offers more than a hero to imitate. It invites us to notice motive, consequence, and grace.`,
        `Here is the heart of the account: ${opening} ${guidance} The Bible's honesty about its people is important; it refuses to flatten them into heroes or villains without context.`,
        `The story asks something of its hearers too. ${seed.practice} Notice that faithfulness is not the same as keeping everyone's approval. It has to do with who God is calling you to become.`,
        `A question to carry: where does ${theme} require both patience and action in your friendships, family, school, or decisions? Bring that question into prayer rather than forcing a quick answer.`,
      ],
      wonder: `Which person in ${seed.title} can you understand most easily, and which one challenges you?`,
      practice: `Practise this: ${seed.practice} ${PRACTICE_SUFFIX[ageId]}`,
      prayer: `God, meet us in our honest questions as we consider ${seed.title}. Give us courage to follow you with wisdom and grace. Amen.`,
      quiz: quizFor(seed, nearby, ageId),
    };
  }

  return {
    title: seed.title,
    minutes: 11,
    pages: [
      `${significance} Read ${seed.title} within the wider biblical story and the social world of ${seed.scripture}. The passage resists reducing faith to a slogan.`,
      `The account itself begins here: ${opening} ${guidance} Reading carefully means noticing both grace and responsibility, and refusing quick conclusions.`,
      `Consider where the story makes you uncomfortable or hopeful. Those reactions can become useful questions for Scripture, trusted adults, trusted church leaders, and prayer.`,
      `Your next step is not to perform a perfect answer but to practise a faithful response. ${seed.practice} ${PRACTICE_SUFFIX[ageId]}`,
      `Close by naming one conviction and one uncertainty. Following Jesus leaves room to hold both before God with humility and hope.`,
    ],
    wonder: `What would it mean to read ${seed.title} with intellectual honesty and a willingness to be changed, rather than only to defend what you already believe?`,
    practice: `An honest next step: ${seed.practice} ${PRACTICE_SUFFIX[ageId]}`,
    prayer: `God of truth and grace, guide us as we listen to ${seed.title}. Keep us humble, observant, and ready to act with love. Amen.`,
    quiz: quizFor(seed, nearby, ageId),
  };
}

export function buildGeneratedStory(seed: StorySeed, nearby: readonly StorySeed[]): Story {
  const variants = {
    "3-5": buildVariant(seed, nearby, "3-5"),
    "6-8": buildVariant(seed, nearby, "6-8"),
    "9-12": buildVariant(seed, nearby, "9-12"),
    "13-15": buildVariant(seed, nearby, "13-15"),
    "16-18": buildVariant(seed, nearby, "16-18"),
  } satisfies Story["variants"];
  const index = Math.max(0, nearby.findIndex((item) => item.slug === seed.slug));
  return {
    slug: seed.slug,
    title: seed.title,
    subtitle: `A Bible story about ${seed.theme.toLowerCase()}, grace, and faithful next steps.`,
    scripture: seed.scripture,
    testament: testamentFor(seed.scripture),
    theme: seed.theme,
    art: artFor(seed.theme),
    accent: ACCENTS[index % ACCENTS.length],
    minutes: 7,
    summary: seed.summary,
    quiz: quizFor(seed, nearby, "9-12"),
    variants,
  };
}

