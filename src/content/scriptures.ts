import type { Scripture } from "./types";

const translation = "World English Bible";

export const SCRIPTURES: readonly Scripture[] = [
  {
    id: "psalm-23",
    reference: "Psalm 23:1",
    text: "Yahweh is my shepherd; I shall lack nothing.",
    theme: "Belonging",
    meaning: {
      little: "God takes care of me like a shepherd takes care of a lamb.",
      young: "God knows what I need and stays close, even when I am unsure.",
      older: "God’s care is personal and steady; I can bring my unmet needs to the Shepherd.",
    },
  },
  {
    id: "psalm-56",
    reference: "Psalm 56:3",
    text: "When I am afraid, I will put my trust in you.",
    theme: "Courage",
    meaning: {
      little: "When I feel scared, I can talk to God.",
      young: "Courage does not mean no fear. It means bringing fear to God and taking the next step.",
      older: "Trust is a practised movement: naming fear honestly and turning toward God within it.",
    },
  },
  {
    id: "isaiah-41",
    reference: "Isaiah 41:10",
    text: "Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God. I will strengthen you. Yes, I will help you.",
    theme: "Presence",
    meaning: {
      little: "God says, “I am with you.” I am not alone.",
      young: "God is with me when I feel weak, and God promises strength and help.",
      older: "God’s presence does not erase every danger, but it means fear and difficulty are not places of abandonment.",
    },
  },
  {
    id: "philippians-4",
    reference: "Philippians 4:6 to 7",
    text: "In nothing be anxious, but in everything, by prayer and petition with thanksgiving, let your requests be made known to God. And the peace of God, which surpasses all understanding, will guard your hearts and your thoughts in Christ Jesus.",
    theme: "Peace",
    meaning: {
      little: "I can tell God about my worries, and God can help my heart feel calm.",
      young: "Prayer is a safe place to put worries. God’s peace can guard my heart even before everything is fixed.",
      older: "Prayer does not require perfect calm. It invites honest need into God’s presence and forms a peace deeper than circumstances.",
    },
  },
  {
    id: "matthew-11",
    reference: "Matthew 11:28",
    text: "Come to me, all you who labour and are heavily burdened, and I will give you rest.",
    theme: "Rest",
    meaning: {
      little: "Jesus says I can come to him when I feel tired.",
      young: "Jesus welcomes tired people. I do not have to pretend I am not carrying too much.",
      older: "Rest is not earned. Jesus invites the weary to bring their weight and receive care, not to perform strength.",
    },
  },
  {
    id: "psalm-139",
    reference: "Psalm 139:14",
    text: "I will give thanks to you, for I am fearfully and wonderfully made. Your works are wonderful. My soul knows that very well.",
    theme: "Identity",
    meaning: {
      little: "God made me carefully and wonderfully.",
      young: "My value is not decided by a score, a follower count, or a bad day. God made me with care.",
      older: "Wonderful does not mean flawless or untouched by pain. It means my life is God’s deliberate work and carries dignity.",
    },
  },
  {
    id: "proverbs-3",
    reference: "Proverbs 3:5 to 6",
    text: "Trust in Yahweh with all your heart, and don’t lean on your own understanding. In all your ways acknowledge him, and he will make your paths straight.",
    theme: "Guidance",
    meaning: {
      little: "I can ask God to help me choose the next good step.",
      young: "Trusting God does not mean I stop thinking. It means I ask God to guide my thinking.",
      older: "Wisdom holds honest thought together with dependence on God; guidance is often discovered in faithful steps, not a single dramatic sign.",
    },
  },
  {
    id: "john-14",
    reference: "John 14:27",
    text: "Peace I leave with you. My peace I give to you; not as the world gives, I give to you. Don’t let your heart be troubled, neither let it be fearful.",
    theme: "Peace",
    meaning: {
      little: "Jesus gives my heart a special peace.",
      young: "Jesus’ peace is not the same as everything being easy. It is his presence with me.",
      older: "Christ’s peace shapes us from within while we face the unfinished parts of life; it is a gift to receive, not a feeling to manufacture.",
    },
  },
  {
    id: "1-john-4",
    reference: "1 John 4:19",
    text: "We love him, because he first loved us.",
    theme: "Love",
    meaning: {
      little: "God loved me first. I can share that love.",
      young: "I do not have to earn God’s love. God’s love comes first and teaches me how to love.",
      older: "Love begins in God’s initiative, freeing me from earning grace and enabling love that is not merely a transaction.",
    },
  },
  {
    id: "micah-6",
    reference: "Micah 6:8",
    text: "He has shown you, O man, what is good. What does Yahweh require of you, but to act justly, to love mercy, and to walk humbly with your God?",
    theme: "Purpose",
    meaning: {
      little: "God wants me to be fair, kind, and close to him.",
      young: "Faith is not just knowing good words. It is doing what is fair, loving mercy, and walking with God.",
      older: "Purpose is shaped by justice, mercy, and humility: three practices that protect faith from becoming self-centred performance.",
    },
  },
  {
    id: "1-peter-5",
    reference: "1 Peter 5:7",
    text: "casting all your worries on him, because he cares for you.",
    theme: "Worry",
    meaning: {
      little: "I can give my worries to God because God cares about me.",
      young: "God invites me to share every worry, not only the big ones.",
      older: "Casting worries is an ongoing practice of trust; caring for the heart also includes asking trusted people for practical support.",
    },
  },
  {
    id: "psalm-34",
    reference: "Psalm 34:18",
    text: "Yahweh is near to those who have a broken heart, and saves those who have a crushed spirit.",
    theme: "Grief",
    meaning: {
      little: "God comes close when my heart feels sad.",
      young: "God is not far away when I cry. I can tell God what hurts.",
      older: "God’s nearness to the brokenhearted is not hollow optimism; lament is an honest language of faith.",
    },
  },
];

export const SCRIPTURE_TRANSLATION = translation;
