export interface Sequence {
  id: string;
  title: string;
  emoji: string;
  scripture: string;
  slug: string;
  events: readonly [string, string, string, string, string];
}

export const SEQUENCES: readonly Sequence[] = [
  { id: "creation", title: "God makes the world", emoji: "🌍", scripture: "Genesis 1", slug: "the-world-god-made", events: ["God makes light", "God makes dry land and plants", "God makes the sun, moon and stars", "God makes fish and birds", "God makes animals and people"] },
  { id: "noah", title: "Noah and the ark", emoji: "🌈", scripture: "Genesis 6 to 9", slug: "noah-builds-the-ark", events: ["God tells Noah to build an ark", "The animals go into the ark", "Rain falls for forty days", "A dove brings back an olive leaf", "God puts a rainbow in the sky"] },
  { id: "joseph", title: "Joseph and his brothers", emoji: "🧥", scripture: "Genesis 37 to 45", slug: "joseph-reveals-himself", events: ["Joseph is given a special coat", "His brothers sell him", "He explains Pharaoh’s dreams", "His hungry brothers come to Egypt", "Joseph tells his brothers who he is"] },
  { id: "moses", title: "The life of Moses", emoji: "🔥", scripture: "Exodus 2 to 20", slug: "the-burning-bush", events: ["Baby Moses is hidden in a basket", "God speaks from a burning bush", "Moses tells Pharaoh to let the people go", "The people cross the sea", "God gives the Ten Commandments"] },
  { id: "david", title: "David’s story", emoji: "🪨", scripture: "1 Samuel 16 to 2 Samuel 5", slug: "david-and-goliath", events: ["Samuel anoints young David", "David brings food to his brothers", "David picks up five smooth stones", "Goliath falls down", "David becomes king of all Israel"] },
  { id: "daniel", title: "Daniel and the lions", emoji: "🦁", scripture: "Daniel 6", slug: "the-lions-den", events: ["Leaders trick the king into making a new law", "Daniel keeps praying to God", "Daniel is put in the lions’ den", "The king hurries back in the morning", "Daniel is lifted out, safe and well"] },
  { id: "jonah", title: "Jonah and the great fish", emoji: "🐋", scripture: "Jonah 1 to 3", slug: "jonah-runs-away", events: ["God sends Jonah to Nineveh", "Jonah gets on a ship going the other way", "The sailors put Jonah into the stormy sea", "Jonah prays inside a great fish", "Jonah goes to Nineveh and the people listen"] },
  { id: "christmas", title: "The first Christmas", emoji: "⭐", scripture: "Luke 1 and 2; Matthew 2", slug: "the-birth-of-jesus", events: ["Gabriel visits Mary", "Mary and Joseph travel to Bethlehem", "Jesus is born and laid in a manger", "The shepherds hurry to see him", "Wise men from the east bring gifts"] },
  { id: "neighbour", title: "The good neighbour", emoji: "🤝", scripture: "Luke 10:25 to 37", slug: "the-good-neighbour", events: ["Robbers hurt a traveller", "A priest walks past him", "A Samaritan stops and bandages him", "The Samaritan takes him to an inn", "He pays the innkeeper to look after him"] },
  { id: "lost-son", title: "The son who came home", emoji: "🏡", scripture: "Luke 15:11 to 32", slug: "the-prodigal-son", events: ["A son asks his father for his share", "He spends all his money far away", "He gets a job feeding pigs", "His father runs to hug him", "The family has a feast"] },
  { id: "easter", title: "The first Easter", emoji: "🌅", scripture: "Luke 22 to 24", slug: "the-first-easter", events: ["Jesus shares a last supper with his friends", "Jesus prays on the Mount of Olives", "Jesus dies on the cross", "His body is laid in a tomb", "The women find the tomb empty"] },
];
