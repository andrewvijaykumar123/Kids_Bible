import type { Scenario } from "../types";

export const loneliness: Scenario = {
  id: "loneliness",
  title: "When I feel alone",
  shortTitle: "Alone",
  icon: "heart",
  color: "violet",
  summary: "For lonely days, feeling left out, or believing nobody understands.",
  keywords: ["lonely", "alone", "left out", "no friends", "nobody", "ignored"],
  scripture: {
    reference: "Deuteronomy 31:8",
    text: "Yahweh himself is who goes before you. He will be with you. He will not fail you nor forsake you.",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "Feeling alone can make our hearts feel quiet and small. You are loved, and there are people who want to be with you.",
      prompt: "Who is someone you feel happy and safe with?",
      practice: "Ask a grown-up for a hug or a few minutes together. Draw a picture of your safe people.",
      prayer: "Jesus, be with me when I feel alone. Thank you for people who love me. Amen.",
    },
    "6-8": {
      empathy: "Everyone feels left out sometimes. It does not mean you are unlovable or invisible.",
      prompt: "When do you feel most alone: at school, online, at home, or somewhere else?",
      practice: "Tell a trusted adult how you feel. Pick one small connection you can make, like saying hello to someone kind or inviting them to do something.",
      prayer: "God, you see me and stay near me. Help me find safe connection and be a friend too. Amen.",
    },
    "9-12": {
      empathy: "Loneliness can hurt even when people are around. It is a signal that you need connection, not proof that you are the problem.",
      prompt: "What kind of connection do you most need right now: someone to listen, someone to belong with, or time with God?",
      practice: "Tell someone you trust. Reach out to one safe person this week, and be honest if online life is making the loneliness worse.",
      prayer: "God, meet me in the quiet. Lead me toward safe people and help me become the kind of friend I need. Amen.",
    },
    "13-15": {
      empathy: "Loneliness can sit beside a full group chat. Feeling unseen does not mean you are unwanted.",
      prompt: "Where do you feel most known, and where are you performing instead of connecting?",
      practice: "Message one trusted person and name the feeling. Choose a screen-free shared activity this week. If loneliness is persistent, tell a parent, counsellor, or health professional.",
      prayer: "God, draw near. Give me courage to reach out and wisdom to build relationships that are safe and real. Amen.",
    },
    "16-18": {
      empathy: "Loneliness is common, but it is not a measure of your worth. It can also be a prompt to seek support and connection.",
      prompt: "What would meaningful connection actually require from you this week?",
      practice: "Reach out to one safe person, join one repeated community activity, and consider professional support if loneliness accompanies ongoing sadness or isolation.",
      prayer: "God, be my steady companion and guide me into honest community. Give me grace to receive love and to give it. Amen.",
    },
  },
};
