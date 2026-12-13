import type { Scenario } from "../types";

export const doubt: Scenario = {
  id: "doubt",
  title: "When I have questions about God",
  shortTitle: "Doubt",
  icon: "question",
  color: "indigo",
  summary: "For hard questions, unanswered prayer, belief, and honest wrestling.",
  keywords: ["doubt", "believe", "question", "prayer answered", "god real", "faith", "suffering"],
  scripture: {
    reference: "Mark 9:24",
    text: "I believe. Help my unbelief!",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "Questions are welcome. It is okay to ask Jesus and safe grown-ups about things you do not understand.",
      prompt: "What is one question you would like to ask?",
      practice: "Tell a grown-up your question. Draw it as a question mark and know that God is not afraid of your questions.",
      prayer: "Jesus, thank you that I can ask you anything. Help me know you love me. Amen.",
    },
    "6-8": {
      empathy: "Even people who love God have questions. Asking is a way of being honest, not a way of being bad.",
      prompt: "What makes believing feel hard right now?",
      practice: "Ask a trusted grown-up your question. Read one short story about Jesus and notice what you think and feel.",
      prayer: "God, help me be honest with my questions and open to your love. Amen.",
    },
    "9-12": {
      empathy: "Doubt is not the opposite of faith; sometimes it is faith asking to grow up.",
      prompt: "Which question feels most important: God’s goodness, the Bible, suffering, prayer, or something else?",
      practice: "Write the question without trying to solve it. Ask a trusted believer or church leader. Be patient; not every question has a quick answer.",
      prayer: "God, meet me in my questions. Keep me curious, honest, and willing to listen. Amen.",
    },
    "13-15": {
      empathy: "Faith can hold honest questions. You do not have to perform certainty to belong.",
      prompt: "What has led to this question: a story you heard, pain you have seen, or something you can’t reconcile?",
      practice: "Learn from more than one wise voice. Bring your question to a trusted adult, pastor, or teacher. Distinguish what you cannot answer from what you are afraid of.",
      prayer: "God, I bring you what I do not understand. Give me humility, curiosity, and enough light for the next step. Amen.",
    },
    "16-18": {
      empathy: "Serious questions about belief are not a failure. They can become the framework for a faith that is truly yours.",
      prompt: "What would it take to investigate this honestly rather than hoping it disappears?",
      practice: "Name the strongest version of the question. Read thoughtfully, seek a wise mentor, and consider what evidence and experience have shaped you. Doubt and devotion can exist in the same prayer.",
      prayer: "God, if you are there, meet me as I seek. Keep me honest and open, and help me love the truth. Amen.",
    },
  },
};
