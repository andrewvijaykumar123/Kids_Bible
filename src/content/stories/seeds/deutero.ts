import type { StorySeed } from "../seed-types";

type Row = [string, string, string, string, string, string];

// Deuterocanonical stories shown to Catholic and Orthodox readers.
const rows = [
  ["tobit-and-the-angel-raphael", "Tobit and the Angel Raphael", "Tobit 5:1 to 12:22", "Trust", "Tobias travels with a guide who is really the angel Raphael, catches a fish, and brings home healing for his father and a new family. Care and prayer run through the whole adventure.", "Pray for someone who is travelling."],
  ["judith-saves-bethulia", "Judith Saves Bethulia", "Judith 8:1 to 13:20", "Courage", "When a siege threatens her town, the widow Judith prays and takes a daring risk. The story honours courage and faith under pressure and is read with care for younger children.", "Ask a grownup how to be brave and wise at the same time."],
  ["susanna-and-the-elders", "Susanna and the Elders", "Daniel 13:1 to 64", "Justice", "Two elders make a false accusation against Susanna, and young Daniel cross-examines them separately and shows the truth. A brave voice protects an innocent woman.", "Speak up for someone who is falsely blamed."],
  ["bel-and-the-dragon", "Bel and the Dragon", "Daniel 14:1 to 42", "Wisdom", "Daniel shows the king that the idol Bel does not eat the offerings, and he refuses to worship a dragon. Wisdom and courage expose false gods.", "Spot something that tries to take God's place in your life."],
  ["the-seven-brothers-and-their-mother", "The Seven Brothers and Their Mother", "2 Maccabees 7:1 to 42", "Faithfulness", "A mother and her sons stay faithful to God under cruel pressure, trusting that God gives life. The story is very serious and is told gently for the young.", "Ask a grownup how people stay faithful when it is hard."],
  ["the-temple-is-rededicated", "The Temple Is Rededicated", "1 Maccabees 4:36 to 59", "Renewal", "Judas Maccabeus and his brothers clean and rededicate the temple, and the people celebrate for eight days. This is the story behind Hanukkah, the festival of lights.", "Light a candle and thank God for bringing light into dark places."],
] as const satisfies readonly Row[];

export const deuterocanonicalSeeds: readonly StorySeed[] = rows.map(
  ([slug, title, scripture, theme, summary, practice]) => ({
    slug,
    title,
    scripture,
    theme,
    summary,
    practice,
  }),
);
