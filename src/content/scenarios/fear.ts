import type { Scenario } from "../types";

export const fear: Scenario = {
  id: "fear",
  title: "When I feel afraid",
  shortTitle: "Afraid",
  icon: "cloud",
  color: "sky",
  summary: "For scary feelings, worried thoughts, and moments when you don’t feel safe.",
  keywords: ["scared", "afraid", "fear", "worried", "worry", "panic", "nightmare"],
  scripture: {
    reference: "Isaiah 41:10",
    text: "Don’t you be afraid, for I am with you. Don’t be dismayed, for I am your God. I will strengthen you. Yes, I will help you.",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "Big things can make our bodies feel scared. You are safe right now, and you are not alone.",
      prompt: "Where do you feel the scared feeling in your body?",
      practice: "Put a hand on your tummy. Take three slow breaths and say, “God is with me.”",
      prayer: "God, stay close when I feel scared. Help me feel safe. Amen.",
    },
    "6-8": {
      empathy: "Feeling afraid does not mean something is wrong with you. Brave people feel scared too.",
      prompt: "What is one thing that helps you feel safe when fear shows up?",
      practice: "Tell a trusted grown-up how you feel. Then choose one small brave step, like turning on a light or asking for a hug.",
      prayer: "God, you are with me even when I am afraid. Give me courage for the next small step. Amen.",
    },
    "9-12": {
      empathy: "Fear can be loud, and it can make everything feel bigger. You do not have to pretend it isn’t there.",
      prompt: "Is this fear warning you about a real danger, or is it telling you a story that may not be true?",
      practice: "Name the fear out loud, take five slow breaths, and tell a trusted adult if it stays strong or keeps you from doing everyday things.",
      prayer: "God, you are near. Help me tell the difference between danger and worry, and give me the help I need. Amen.",
    },
    "13-15": {
      empathy: "Fear can show up as a racing mind, a tight chest, or wanting to avoid something. It is information, not a verdict about you.",
      prompt: "What is the fear telling you, and what might a wise, caring friend say back to it?",
      practice: "Write the worry in one line. Add one thing you can control and one person you can ask for support. If fear is frequent or overwhelming, speak with a trusted adult or health professional.",
      prayer: "God, meet me in the anxiety. Give me ground beneath my feet and the humility to receive help. Amen.",
    },
    "16-18": {
      empathy: "Fear narrows attention and makes uncertainty feel like certainty. You do not have to solve every feeling alone.",
      prompt: "What would faithful courage look like here, not the absence of fear, but the next honest, wise action?",
      practice: "Separate the facts from the story your mind is telling. Take one grounded action, tell someone you trust, and seek professional support if fear is affecting sleep, school, or daily life.",
      prayer: "God, hold what I cannot control. Give me wisdom, support, and courage for the next step. Amen.",
    },
  },
};
