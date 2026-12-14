import type { Scenario } from "../types";

export const honesty: Scenario = {
  id: "honesty",
  title: "When telling the truth is hard",
  shortTitle: "Honesty",
  icon: "sun",
  color: "gold",
  summary: "For mistakes, hiding things, guilt, and choosing truthful words.",
  keywords: ["lied", "lie", "truth", "honest", "guilty", "mistake", "hid", "confess"],
  scripture: {
    reference: "Ephesians 4:25",
    text: "Therefore, putting away falsehood, speak truth each one with his neighbour. For we are members of one another.",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "It can feel scary to tell the truth after a mistake. God loves you and can help you be brave.",
      prompt: "What would you like a safe grown-up to know?",
      practice: "Say, “I need to tell you something true.” Tell one grown-up the truth and ask what repair can look like.",
      prayer: "God, help me be brave enough to tell the truth. Thank you that you still love me. Amen.",
    },
    "6-8": {
      empathy: "Everyone makes mistakes. Hiding them can make us feel worried; telling the truth can help us breathe again.",
      prompt: "What are you worried will happen if you tell the truth?",
      practice: "Choose a calm grown-up, tell the truth without making excuses, and ask how you can make it right.",
      prayer: "God, give me brave truth words and help me repair what I can. Amen.",
    },
    "9-12": {
      empathy: "Honesty is not just about never being wrong. It is about being willing to tell the truth when it costs you something.",
      prompt: "What made the lie feel safer in the moment, and what is it costing you now?",
      practice: "Tell the truth soon, own your part without a long excuse, and make a real repair. Ask God for help with the fear underneath.",
      prayer: "God, help me love truth more than looking good. Make me honest, humble, and willing to repair. Amen.",
    },
    "13-15": {
      empathy: "Shame makes us hide. Grace makes it possible to come into the light and face the consequences with courage.",
      prompt: "What are you afraid the truth will reveal about you?",
      practice: "Write out the truth first if you need to. Choose the right person, tell it without blaming, and make your repair specific.",
      prayer: "God, keep me honest and humble. Let your grace be stronger than my fear. Amen.",
    },
    "16-18": {
      empathy: "Integrity is formed in small moments when nobody claps. Honesty can cost face, status, or comfort, and still be the free choice.",
      prompt: "Who are you becoming when no one is watching?",
      practice: "Correct the record, tell the truth to a safe person, and make restitution where possible. Do not expose yourself to harm in order to be transparent; seek wise support.",
      prayer: "God, form truth in my private life. Help me repair harm and choose integrity even when it is costly. Amen.",
    },
  },
};
