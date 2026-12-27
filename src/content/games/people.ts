export interface Character {
  id: string;
  name: string;
  /** 1 is well known to young children; 2 is for older readers. */
  level: 1 | 2;
  /** From hardest to easiest. */
  clues: readonly [string, string, string];
  scripture: string;
  slug: string;
}

export const CHARACTERS: readonly Character[] = [
  { id: "noah", name: "Noah", level: 1, clues: ["I had three sons: Shem, Ham and Japheth.", "God put a rainbow in the sky after the rain stopped.", "I built the ark and the animals came inside."], scripture: "Genesis 6 to 9", slug: "noah-builds-the-ark" },
  { id: "abraham", name: "Abraham", level: 1, clues: ["God told me to leave my home for a land he would show me.", "I became the father of Isaac when I was a hundred years old.", "God told me to look up and count the stars."], scripture: "Genesis 12 to 21", slug: "the-call-of-abram" },
  { id: "joseph", name: "Joseph", level: 1, clues: ["I forgave the brothers who had hurt me.", "I was sold and taken to Egypt.", "My father gave me a special coat."], scripture: "Genesis 37 to 45", slug: "josephs-dreams" },
  { id: "moses", name: "Moses", level: 1, clues: ["I told God that I was not good at speaking.", "God called my name from a burning bush.", "I led God’s people through the sea."], scripture: "Exodus 3 to 14", slug: "the-burning-bush" },
  { id: "samuel", name: "Samuel", level: 1, clues: ["My mother Hannah prayed for me before I was born.", "I grew up helping Eli in God’s house.", "God called my name in the night."], scripture: "1 Samuel 1 to 3", slug: "samuel-hears-god" },
  { id: "david", name: "David", level: 1, clues: ["I was the youngest son of Jesse.", "I looked after sheep and played the harp.", "I faced Goliath with a sling and a stone."], scripture: "1 Samuel 16 and 17", slug: "david-and-goliath" },
  { id: "daniel", name: "Daniel", level: 1, clues: ["I was taken from my home to Babylon.", "I prayed three times a day, even when it was not allowed.", "God kept me safe in a den of lions."], scripture: "Daniel 1 to 6", slug: "the-lions-den" },
  { id: "jonah", name: "Jonah", level: 1, clues: ["God sent me to the city of Nineveh.", "I ran away on a ship and a great storm came.", "I spent three days inside a great fish."], scripture: "Jonah 1 to 3", slug: "jonah-runs-away" },
  { id: "esther", name: "Esther", level: 1, clues: ["My cousin Mordecai raised me.", "I became queen in Persia.", "I bravely went to the king to save my people."], scripture: "Esther 2 to 5", slug: "esther-goes-to-the-king" },
  { id: "ruth", name: "Ruth", level: 1, clues: ["I came from the land of Moab.", "I gathered leftover grain in a field.", "I told Naomi, “Where you go, I will go.”"], scripture: "Ruth 1 and 2", slug: "ruth-chooses-loyalty" },
  { id: "elijah", name: "Elijah", level: 1, clues: ["I went up to heaven in a whirlwind.", "I prayed on Mount Carmel and God sent fire.", "Ravens brought me bread and meat."], scripture: "1 Kings 17 to 2 Kings 2", slug: "elijah-and-the-ravens" },
  { id: "mary", name: "Mary, the mother of Jesus", level: 1, clues: ["I lived in Nazareth.", "The angel Gabriel brought me surprising news.", "I laid my baby in a manger."], scripture: "Luke 1 and 2", slug: "marys-visit-from-gabriel" },
  { id: "peter", name: "Peter", level: 1, clues: ["I said I did not know Jesus, and later he forgave me.", "I left my fishing nets to follow Jesus.", "I got out of a boat and walked on water towards Jesus."], scripture: "Matthew 14:22 to 33", slug: "jesus-walks-on-water" },
  { id: "zacchaeus", name: "Zacchaeus", level: 1, clues: ["I was a rich tax collector in Jericho.", "I gave half of what I owned to the poor.", "I climbed a tree so I could see Jesus."], scripture: "Luke 19:1 to 10", slug: "zacchaeus-climbs-a-tree" },
  { id: "john-baptist", name: "John the Baptist", level: 1, clues: ["I ate locusts and wild honey.", "I told people to get ready for someone greater than me.", "I baptised Jesus in the river Jordan."], scripture: "Matthew 3", slug: "the-baptism-of-jesus" },
  { id: "gideon", name: "Gideon", level: 2, clues: ["An angel found me threshing wheat in a winepress.", "I put out a fleece to be sure of God’s call.", "God won a battle with my three hundred men."], scripture: "Judges 6 and 7", slug: "gideons-small-army" },
  { id: "deborah", name: "Deborah", level: 2, clues: ["People came to me under a palm tree to settle their questions.", "I was a prophet and a judge in Israel.", "Barak would not go into battle without me."], scripture: "Judges 4", slug: "deborah-leads-israel" },
  { id: "solomon", name: "Solomon", level: 2, clues: ["The queen of Sheba travelled far to test me with hard questions.", "When God said I could ask for anything, I asked for wisdom.", "I built the temple in Jerusalem."], scripture: "1 Kings 3 to 10", slug: "solomon-asks-for-wisdom" },
  { id: "nehemiah", name: "Nehemiah", level: 2, clues: ["I was cupbearer to a king.", "I wept and prayed when I heard about Jerusalem.", "I led the people as they rebuilt the city wall."], scripture: "Nehemiah 1 to 6", slug: "nehemiah-prays-and-plans" },
  { id: "thomas", name: "Thomas", level: 2, clues: ["I said, “Let’s go also, that we may die with him.”", "I was not there when Jesus first came to his friends after he rose.", "When I saw Jesus I said, “My Lord and my God!”"], scripture: "John 20:24 to 29", slug: "thomas-sees-jesus" },
  { id: "mary-magdalene", name: "Mary Magdalene", level: 2, clues: ["I went to the tomb early, while it was still dark.", "I thought Jesus was the gardener until he said my name.", "I told the disciples, “I have seen the Lord!”"], scripture: "John 20:1 to 18", slug: "mary-magdalene-meets-jesus" },
  { id: "paul", name: "Paul", level: 2, clues: ["I was shipwrecked on my way to Rome.", "A bright light stopped me on the road to Damascus.", "I wrote many of the letters in the New Testament."], scripture: "Acts 9 to 28", slug: "saul-meets-jesus" },
  { id: "lydia", name: "Lydia", level: 2, clues: ["I sold purple cloth.", "I met Paul beside a river in Philippi.", "I believed in Jesus and opened my home to his friends."], scripture: "Acts 16:11 to 15", slug: "lydia-opens-her-home" },
];
