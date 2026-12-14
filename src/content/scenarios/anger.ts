import type { Scenario } from "../types";

export const anger: Scenario = {
  id: "anger",
  title: "When I feel really angry",
  shortTitle: "Angry",
  icon: "flame",
  color: "ember",
  summary: "For hot anger, unfair situations, frustration, and big reactions.",
  keywords: ["angry", "anger", "furious", "mad", "unfair", "frustrated", "shouted"],
  scripture: {
    reference: "James 1:19 to 20",
    text: "Let every man be swift to hear, slow to speak, and slow to anger; for the anger of man doesn’t produce the righteousness of God.",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "Big anger can feel hot and loud. All feelings are okay, but hurting people is not okay.",
      prompt: "What helps your body feel calmer: stretching, hugging something soft, or finding a quiet place?",
      practice: "Stomp like an elephant three times, then take three big breaths with a grownup.",
      prayer: "God, help my angry feelings become calm words. Amen.",
    },
    "6-8": {
      empathy: "Anger often shows up when something feels unfair or important to us. You can learn what to do with it.",
      prompt: "What happened, and what did you want someone to understand?",
      practice: "Step away from the person. Take a slow breath, name the feeling, and choose words like “I feel angry because…”",
      prayer: "God, help me be slow to speak and kind with my strength. Amen.",
    },
    "9-12": {
      empathy: "Anger can alert you to something wrong, but it becomes dangerous when it chooses the actions for you.",
      prompt: "What is underneath the anger: hurt, embarrassment, unfairness, or feeling unheard?",
      practice: "Pause before sending the message or speaking. Name the need, choose a calm action, and repair anything your anger damaged.",
      prayer: "God, give me a steady heart and honest words. Help me use anger without letting it use me. Amen.",
    },
    "13-15": {
      empathy: "Anger is often a quick response to hurt, fear, or violation. You are responsible for what you do with it, not for having the feeling.",
      prompt: "What would help you express the real issue without attacking the person?",
      practice: "Use a pause: stop, breathe, name the feeling and need, then choose a response. Apologise and make repair if you hurt someone.",
      prayer: "God, keep me from words I cannot take back. Give me the courage to name pain without causing more. Amen.",
    },
    "16-18": {
      empathy: "Anger can motivate justice, but unchecked it can damage relationships and escalate harm. Distance and de-escalation are strengths.",
      prompt: "Is this a moment for a boundary, a conversation, a pause, or asking someone else to help?",
      practice: "Leave a heated situation safely. Write before you respond. Own your impact without excusing someone else’s behaviour, and seek support for chronic anger or abuse.",
      prayer: "God, give me wisdom with my power. Let my words and actions repair rather than wound. Amen.",
    },
  },
};
