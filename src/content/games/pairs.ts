export interface BiblePair {
  id: string;
  emoji: string;
  who: string;
  what: string;
  fact: string;
}

export const BIBLE_PAIRS: readonly BiblePair[] = [
  { id: "noah", emoji: "🚢", who: "Noah", what: "Built the ark", fact: "Noah trusted God and built an ark. (Genesis 6)" },
  { id: "moses", emoji: "🌊", who: "Moses", what: "Crossed the sea", fact: "God opened the sea so Moses and the people could cross. (Exodus 14)" },
  { id: "david", emoji: "🪨", who: "David", what: "Faced Goliath", fact: "David trusted God when he faced Goliath. (1 Samuel 17)" },
  { id: "daniel", emoji: "🦁", who: "Daniel", what: "Safe with lions", fact: "God kept Daniel safe in the lions’ den. (Daniel 6)" },
  { id: "jonah", emoji: "🐋", who: "Jonah", what: "Inside a great fish", fact: "Jonah prayed to God from inside a great fish. (Jonah 2)" },
  { id: "joseph", emoji: "🧥", who: "Joseph", what: "Had a special coat", fact: "Joseph’s father gave him a special coat. (Genesis 37)" },
  { id: "ruth", emoji: "🌾", who: "Ruth", what: "Gathered grain", fact: "Ruth gathered grain to care for Naomi. (Ruth 2)" },
  { id: "esther", emoji: "👑", who: "Esther", what: "Became a brave queen", fact: "Queen Esther spoke up to save her people. (Esther 5)" },
  { id: "mary", emoji: "👼", who: "Mary", what: "Met Gabriel", fact: "The angel Gabriel told Mary she would have a son, Jesus. (Luke 1)" },
  { id: "zacchaeus", emoji: "🌳", who: "Zacchaeus", what: "Climbed a tree", fact: "Zacchaeus climbed a tree to see Jesus. (Luke 19)" },
  { id: "peter", emoji: "🎣", who: "Peter", what: "Left his nets", fact: "Peter left his fishing nets to follow Jesus. (Matthew 4)" },
  { id: "elijah", emoji: "🔥", who: "Elijah", what: "Fire on Mount Carmel", fact: "Elijah prayed and God sent fire. (1 Kings 18)" },
  { id: "abraham", emoji: "⭐", who: "Abraham", what: "Looked at the stars", fact: "God told Abraham his family would be like the stars. (Genesis 15)" },
  { id: "samuel", emoji: "🌙", who: "Samuel", what: "Heard God at night", fact: "God called Samuel’s name in the night. (1 Samuel 3)" },
  { id: "solomon", emoji: "🏛️", who: "Solomon", what: "Built the temple", fact: "Solomon built a temple for God. (1 Kings 6)" },
];
