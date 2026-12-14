import type { Scenario } from "../types";

export const forgiveness: Scenario = {
  id: "forgiveness",
  title: "When I need to forgive",
  shortTitle: "Forgiveness",
  icon: "hands",
  color: "amber",
  summary: "For hurt, sorry feelings, broken trust, and the difference between forgiveness and safety.",
  keywords: ["forgive", "forgiveness", "sorry", "betrayed", "trust", "resentment", "apologise"],
  scripture: {
    reference: "Colossians 3:13",
    text: "Bear with each other, and forgive each other, if anyone has a complaint against any. Even as Christ forgave you, so you also do.",
  },
  needsAdult: false,
  variants: {
    "3-5": {
      empathy: "When someone hurts us, our heart can feel sore. Saying sorry and forgiving can help our hearts begin to heal.",
      prompt: "What would help you feel safe and cared for right now?",
      practice: "Tell a grown-up how you feel. If it is safe, say, “You hurt me,” or “I’m sorry I hurt you.”",
      prayer: "Jesus, help me tell the truth about hurt and learn to forgive. Amen.",
    },
    "6-8": {
      empathy: "Forgiveness does not mean the hurt did not matter. It means we stop letting revenge make our choices.",
      prompt: "Do you need to say sorry, receive an apology, or ask a grown-up for help?",
      practice: "First tell a trusted adult what happened. When it is safe, use honest words and ask what repair would look like.",
      prayer: "God, help me be honest about hurt and willing to make peace. Keep me safe and kind. Amen.",
    },
    "9-12": {
      empathy: "Forgiveness is a process, not pretending everything is fine. Trust may need to be rebuilt slowly.",
      prompt: "What needs to be repaired, and what boundary would help you feel safe?",
      practice: "Separate forgiveness from access. You can release revenge and still tell a trusted adult or keep a safe boundary. Apologise for your part clearly.",
      prayer: "God, free me from bitterness and give me wisdom for trust. Help me choose repair over revenge. Amen.",
    },
    "13-15": {
      empathy: "Forgiving does not erase the impact of harm, and it does not obligate you to remain in an unsafe relationship.",
      prompt: "What are you hoping will happen, repair, peace in yourself, or the return of trust?",
      practice: "Name the harm without minimising it. Take the apology/repair path only if it is safe. Bring serious or repeated harm to a trusted adult rather than carrying it alone.",
      prayer: "God, hold my anger and my grief. Lead me toward freedom without asking me to call harm good. Amen.",
    },
    "16-18": {
      empathy: "Forgiveness is not amnesia, approval, or forced reconciliation. It is the decision to release personal revenge to God.",
      prompt: "What would freedom from this burden look like, while still keeping wise boundaries?",
      practice: "Write honestly about harm and what safety requires. Forgive as you are able, seek wise counsel, and report abuse or threats to the appropriate authorities.",
      prayer: "God, meet me in the wound. Give me grace without denial, forgiveness without endangerment, and wisdom for the next step. Amen.",
    },
  },
};
