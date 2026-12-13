import type { Scenario } from "../types";

export const purpose: Scenario = {
  id: "purpose",
  title: "When I wonder what I’m for",
  shortTitle: "Purpose",
  icon: "compass",
  color: "teal",
  summary: "For questions about gifts, choices, identity, and what matters.",
  keywords: ["purpose", "future", "calling", "gifts", "career", "identity", "what should I do"],
  scripture: {
    reference: "Micah 6:8",
    text: "He has shown you, O man, what is good. What does Yahweh require of you, but to act justly, to love mercy, and to walk humbly with your God?",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "God made you with love and gave you kind hands and a wonderful mind to explore the world.",
      prompt: "What is something you love doing or making?",
      practice: "Draw something you enjoy. Tell a grown-up, “This is something I love.”",
      prayer: "God, thank you for making me me. Help me use my life to love people. Amen.",
    },
    "6-8": {
      empathy: "You do not have to know your whole future right now. You can notice what you love, what you are good at, and who needs help.",
      prompt: "What is one thing you enjoy that also helps or encourages someone?",
      practice: "Try one new activity and ask a trusted adult what they notice in you. You are learning, not auditioning for your future.",
      prayer: "God, thank you for the gifts I am discovering. Help me use them with kindness.” Amen.",
    },
    "9-12": {
      empathy: "Purpose is often discovered in ordinary faithfulness, not in one perfect career choice.",
      prompt: "Which activities make you feel most alive, and which ones also help others?",
      practice: "Try one small responsibility or service project. Ask a trusted adult what they notice about your gifts and strengths.",
      prayer: "God, guide my choices. Make me useful in small things and faithful in love. Amen.",
    },
    "13-15": {
      empathy: "Questions about identity and calling are healthy. Your worth is not your grades, a career plan, or other people’s approval.",
      prompt: "What do you do because it matters, not only because it earns praise?",
      practice: "Explore one interest through a real experience. Talk with someone doing that work. Keep your character and relationships at the centre of the plan.",
      prayer: "God, shape my desires and my decisions. Give me courage to serve where I am. Amen.",
    },
    "16-18": {
      empathy: "Purpose is not one hidden career door you must find. It is formed through relationships, service, character, and a series of faithful choices.",
      prompt: "What kind of person do you want to become, and what kind of need do you feel drawn to serve?",
      practice: "Design a small experiment: volunteer, shadow someone, take a course, or interview a practitioner. Separate vocation from pressure to prove your value.",
      prayer: "God, guide my next step. Help me use my gifts for love, justice, and humility. Amen.",
    },
  },
};
