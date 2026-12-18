import type { PropId } from "@/components/scene/spec";

export interface PropFact {
  label: string;
  fact: string;
  reference: string;
}

/** Short, plain-language context for the objects shown in story scenes. Pending named theological review. */
export const PROP_FACTS: Record<PropId, PropFact> = {
  ark: { label: "The ark", fact: "God kept Noah, his family and the animals safe through the great flood.", reference: "Genesis 6 to 9" },
  rainbow: { label: "Rainbow", fact: "God gave the rainbow as a sign of his promise never to flood the whole earth again.", reference: "Genesis 9:13" },
  tablets: { label: "Stone tablets", fact: "God gave Moses the Ten Commandments on stone tablets to show his people how to love him and others.", reference: "Exodus 20" },
  staff: { label: "Staff", fact: "A shepherd uses a staff to guide and protect the sheep. David says God's care is a comfort like that.", reference: "Psalm 23:4" },
  harp: { label: "Harp", fact: "David played the harp, and its music helped calm King Saul. Many of David's songs are in the book of Psalms.", reference: "1 Samuel 16:23" },
  sling: { label: "Sling", fact: "David faced the giant Goliath with a sling and a stone, trusting God to help him.", reference: "1 Samuel 17:49" },
  boat: { label: "Boat", fact: "Many of Jesus' friends were fishermen. They often crossed the Sea of Galilee in boats with him.", reference: "Mark 4:36" },
  cross: { label: "Cross", fact: "Jesus died on a cross because he loves us, and three days later he rose again.", reference: "Luke 23 and 24" },
  crown: { label: "Crown", fact: "A crown shows a king. The Bible calls Jesus the King of kings.", reference: "Revelation 19:16" },
  star: { label: "Star", fact: "Wise men saw a special star and followed it to find the young Jesus.", reference: "Matthew 2:2" },
  manger: { label: "Manger", fact: "A manger is a feeding box for animals. Baby Jesus was laid in one after he was born.", reference: "Luke 2:7" },
  fire: { label: "Fire", fact: "In the Bible, fire often shows God's presence, like the bush that burned but was not burned up.", reference: "Exodus 3:2" },
  scroll: { label: "Scroll", fact: "The Scriptures were written on scrolls. Jesus read from one in his hometown.", reference: "Luke 4:17" },
  bread: { label: "Bread", fact: "Jesus said, \u201CI am the bread of life.\u201D He gives us what we truly need.", reference: "John 6:35" },
  well: { label: "Well", fact: "Jesus asked a woman at a well for a drink, and told her about living water that never runs dry.", reference: "John 4:7 to 14" },
  tree: { label: "Tree", fact: "The Bible says a person who trusts God is like a tree planted by streams of water.", reference: "Psalm 1:3" },
  wall: { label: "City wall", fact: "The walls of Jericho fell as God's people obeyed him. Later, Nehemiah led people to rebuild Jerusalem's wall.", reference: "Joshua 6" },
  lamp: { label: "Lamp", fact: "God's word is described as a lamp that lights the way, one step at a time.", reference: "Psalm 119:105" },
  cup: { label: "Cup", fact: "David sings that God fills his cup until it overflows. God gives more than enough.", reference: "Psalm 23:5" },
  net: { label: "Fishing net", fact: "Jesus called fishermen to follow him and promised to teach them to gather people, not just fish.", reference: "Luke 5:10" },
  sword: { label: "Sword", fact: "The Bible uses a sword as a picture of God's word. It is a picture, not a call to fight people.", reference: "Ephesians 6:17" },
  ladder: { label: "Ladder", fact: "Jacob dreamed of a ladder reaching to heaven, and God promised to be with him.", reference: "Genesis 28:12 to 15" },
  cloud: { label: "Cloud", fact: "God led his people through the desert with a pillar of cloud by day.", reference: "Exodus 13:21" },
  chariot: { label: "Chariot", fact: "Elijah was taken up to heaven in a whirlwind with a chariot and horses of fire.", reference: "2 Kings 2:11" },
  throne: { label: "Throne", fact: "A throne is a king's seat. The prophet Isaiah saw God as the great King on a high throne.", reference: "Isaiah 6:1" },
  heart: { label: "Heart", fact: "People look at the outside, but God looks at the heart.", reference: "1 Samuel 16:7" },
  coin: { label: "Coin", fact: "Jesus told of a woman who searched for one lost coin and celebrated when she found it. God celebrates when we are found.", reference: "Luke 15:8 to 10" },
  stone: { label: "Stones", fact: "God's people piled up stones to remember what God had done for them.", reference: "Joshua 4:7" },
  altar: { label: "Altar", fact: "After the flood, Noah built an altar to say thank you to God.", reference: "Genesis 8:20" },
  tent: { label: "Tent", fact: "Abraham and Sarah lived in tents as they travelled, trusting God's promise.", reference: "Genesis 18:1" },
  dove: { label: "Dove", fact: "A dove brought Noah an olive leaf. When Jesus was baptised, the Spirit came down like a dove.", reference: "Matthew 3:16" },
  sheep: { label: "Sheep", fact: "Jesus says he is the good shepherd who knows his sheep and takes care of them.", reference: "John 10:11" },
  lion: { label: "Lion", fact: "Daniel was put in a den of lions, and God kept him safe all night.", reference: "Daniel 6:22" },
  fish: { label: "Fish", fact: "A boy shared two small fish and five loaves, and Jesus fed thousands of people.", reference: "John 6:9" },
  donkey: { label: "Donkey", fact: "Jesus rode a donkey into Jerusalem while people cheered and praised God.", reference: "Luke 19:35 to 38" },
  camel: { label: "Camel", fact: "Rebekah kindly gave water to a stranger's camels, and that kindness changed her life.", reference: "Genesis 24:19" },
  serpent: { label: "Serpent", fact: "A sneaky snake made Adam and Eve doubt what God had said. God still loved them and kept caring for them.", reference: "Genesis 3" },
  raven: { label: "Raven", fact: "God sent ravens to bring Elijah bread and meat when he was hungry.", reference: "1 Kings 17:6" },
  bull: { label: "Bull", fact: "On Mount Carmel, Elijah prayed and God answered, showing that he is the one true God.", reference: "1 Kings 18" },
  wheat: { label: "Wheat", fact: "Ruth gathered leftover wheat in the fields, and God cared for her and Naomi.", reference: "Ruth 2:2" },
  jar: { label: "Jars", fact: "A widow's jars of oil kept filling until she had enough, because God provided.", reference: "2 Kings 4:1 to 7" },
};
