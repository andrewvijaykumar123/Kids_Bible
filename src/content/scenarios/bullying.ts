import type { Scenario } from "../types";

export const bullying: Scenario = {
  id: "bullying",
  title: "When someone is being hurt",
  shortTitle: "Bullying",
  icon: "shield",
  color: "coral",
  summary: "For unkind words, exclusion, threats, or seeing someone else treated badly.",
  keywords: ["bully", "bullied", "mean", "threat", "laughed at", "left out", "harassed"],
  scripture: {
    reference: "Psalm 34:18",
    text: "Yahweh is near to those who have a broken heart, and saves those who have a crushed spirit.",
  },
  needsAdult: true,
  variants: {
    "3-5": {
      empathy: "Being hurt or left out is not okay. You deserve to feel safe, and a grown-up can help.",
      prompt: "Who is a safe grown-up you could tell?",
      practice: "Go to a safe grown-up and use brave words: “Someone is being mean, and I need help.”",
      prayer: "God, please keep me safe and send kind helpers. Amen.",
    },
    "6-8": {
      empathy: "It is not your fault if someone treats you badly. Hiding it can make the hurt feel heavier.",
      prompt: "What happened, and which grown-up can help you make a safety plan?",
      practice: "Tell a parent, teacher, or another trusted adult today. Keep evidence if it happens online, and do not face it alone.",
      prayer: "God, be near to me and help kind, responsible adults protect what is hurting. Amen.",
    },
    "9-12": {
      empathy: "Bullying is about someone using power to hurt another person. You are not responsible for fixing it alone.",
      prompt: "Who is safe enough to tell, and what would you like them to do first?",
      practice: "Tell a trusted adult at home and at school. Save screenshots of online bullying without replying. Stay near supportive friends when possible.",
      prayer: "God, you see what is happening. Give me courage to ask for help and surround me with safe people. Amen.",
    },
    "13-15": {
      empathy: "Being bullied can affect your sense of safety, confidence, and sleep. You deserve support, not blame.",
      prompt: "Which adult or service can help you document what is happening and make a plan that protects you?",
      practice: "Document what happened, tell a trusted adult, and avoid confronting the person alone. If there is a threat of violence, contact a guardian and local authorities.",
      prayer: "God, be near to me and give me wise people who will act. Help me protect my safety and worth. Amen.",
    },
    "16-18": {
      empathy: "Bullying and harassment are not ordinary conflict, and you do not have to manage them alone.",
      prompt: "What support would make you safer: at school, online, at home, or with a professional?",
      practice: "Preserve evidence, tell a trusted adult, and use formal reporting routes. If you are in immediate danger, contact local emergency services. Your safety comes before keeping the peace.",
      prayer: "God, give me protection, clarity, and people who will stand with me. Help me treat others with dignity too. Amen.",
    },
  },
};
