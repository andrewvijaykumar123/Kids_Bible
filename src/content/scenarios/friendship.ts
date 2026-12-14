import type { Scenario } from "../types";

export const friendship: Scenario = {
  id: "friendship",
  title: "When friendship feels tricky",
  shortTitle: "Friendship",
  icon: "users",
  color: "mint",
  summary: "For arguments, changing friendships, peer pressure, and being a good friend.",
  keywords: ["friend", "friendship", "argument", "peer pressure", "fit in", "group", "conflict"],
  scripture: {
    reference: "Proverbs 17:17",
    text: "A friend loves at all times; and a brother is born for adversity.",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "Friends can make us happy, and sometimes friends need help learning how to share and be kind.",
      prompt: "What happened with your friend, and how did it make you feel?",
      practice: "Use kind words: “I don’t like that. Please stop.” Then find a grown-up if you need help.",
      prayer: "Jesus, help me be a kind friend and ask for help when I need it. Amen.",
    },
    "6-8": {
      empathy: "Friendship can feel wonderful and confusing. Good friends still make mistakes sometimes.",
      prompt: "What would you like your friend to understand?",
      practice: "Choose a calm time to talk. Use an “I feel…” sentence, listen to their side, and decide what kind of repair is needed.",
      prayer: "God, help me speak kindly, listen well, and choose friends who help me grow. Amen.",
    },
    "9-12": {
      empathy: "Arguments do not always mean a friendship is over. But pressure to do something you know is wrong is not real friendship.",
      prompt: "Is this a disagreement you can repair, or is someone asking you to ignore your values?",
      practice: "Tell the person how you feel and what you need. If they keep pressuring or hurting you, step back and tell a trusted adult.",
      prayer: "God, give me good boundaries and a generous heart. Help me choose friendships where truth and kindness can grow. Amen.",
    },
    "13-15": {
      empathy: "Friendships change, and belonging can feel urgent. You do not have to earn a place by abandoning your values.",
      prompt: "What does this friendship bring out in you, and what does it ask you to hide?",
      practice: "Name one boundary you want to keep. Practise a simple “no” or “I’m not comfortable with that,” and spend time with people who respect it.",
      prayer: "God, teach me to love without disappearing. Give me friendships rooted in honesty and mutual care. Amen.",
    },
    "16-18": {
      empathy: "Friendship is one of the strongest forces in your life. It can be life-giving, and it can also become coercive.",
      prompt: "Where do you feel genuinely known, and where are you performing for belonging?",
      practice: "Have a direct conversation about a recurring issue. Set a boundary, listen, and watch for change rather than promises. Seek support if a relationship is controlling or unsafe.",
      prayer: "God, give me courage to be known and wisdom to choose relationships that honour you and me. Amen.",
    },
  },
};
