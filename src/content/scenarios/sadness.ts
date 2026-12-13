import type { Scenario } from "../types";

export const sadness: Scenario = {
  id: "sadness",
  title: "When my heart feels heavy",
  shortTitle: "Sad",
  icon: "rain",
  color: "blue",
  summary: "For tears, disappointment, grief, and days that feel low.",
  keywords: ["sad", "cry", "crying", "grief", "hurt", "heavy", "depressed", "down"],
  scripture: {
    reference: "Psalm 34:18",
    text: "Yahweh is near to those who have a broken heart, and saves those who have a crushed spirit.",
  },
  needsAdult: true,
  variants: {
    "3-5": {
      empathy: "It is okay to feel sad. Tears can come when something hurts, and a grown-up can stay close with you.",
      prompt: "Would you like a hug, a quiet place, or someone to listen?",
      practice: "Tell a grown-up, “My heart feels sad.” You do not have to be alone with the feeling.",
      prayer: "Jesus, stay close to me. Please help me feel loved. Amen.",
    },
    "6-8": {
      empathy: "Sadness is not something to be ashamed of. Your feelings matter, and you deserve company.",
      prompt: "What made your heart feel heavy today?",
      practice: "Tell a parent or trusted grown-up how you feel. Ask for company, and choose one tiny kind thing for your body: water, rest, or a gentle walk.",
      prayer: "God, be near to my sad heart. Thank you that I can tell you how I feel. Amen.",
    },
    "9-12": {
      empathy: "Sadness can make everything feel slower or heavier. You do not have to rush it away, but you do not have to carry it by yourself either.",
      prompt: "What does your heart need most right now: comfort, honesty, distraction, or someone to listen?",
      practice: "Tell a trusted adult. If the sadness lasts a long time or stops you doing everyday things, ask a parent or doctor for more support.",
      prayer: "God, you are close to the broken-hearted. Hold me and lead me toward help. Amen.",
    },
    "13-15": {
      empathy: "Low moods can be real and heavy. They deserve care, not judgment or a quick Bible verse to make them disappear.",
      prompt: "When did this heaviness begin, and who is safe enough to know the truth?",
      practice: "Tell a trusted adult this week. Seek professional support if low mood, sleep changes, or hopelessness lasts or gets worse. If you might harm yourself, tell someone immediately and contact local emergency help.",
      prayer: "God, stay near me in the dark. Give me honesty and courage to reach for the help I need. Amen.",
    },
    "16-18": {
      empathy: "You do not need to explain or tidy your sadness before bringing it to God or to another person.",
      prompt: "What support would actually help this week: emotional, practical, professional, or spiritual?",
      practice: "Tell one trusted person today. If you are struggling to function or having thoughts of harming yourself, contact a crisis service or local emergency number now; do not wait alone.",
      prayer: "God, meet me in this heaviness. Give me people who can help and the grace to receive care. Amen.",
    },
  },
};
