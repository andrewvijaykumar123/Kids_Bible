export const AI_FEATURES = [
  "passage_help",
  "word_help",
  "story_help",
  "companion_followup",
] as const;

export type AiFeature = (typeof AI_FEATURES)[number];
export type AgeId = "3-5" | "6-8" | "9-12" | "13-15" | "16-18";
export type ReadingTier = "little" | "young" | "older";

export interface AiContext {
  feature: AiFeature;
  ageId: AgeId;
  readingTier: ReadingTier;
  title: string;
  reference: string;
  excerpt: string;
  context: string;
  allowedRefs: string[];
  focus?: string;
  question?: string;
  glossaryTerm?: string;
  glossaryDefinition?: string;
}

export interface AiPayload {
  title?: string;
  summary?: string;
  explanation?: string;
  question: string;
  action?: string;
  scriptureRefs: string[];
}

export interface AiSuccess {
  kind: "ai";
  data: AiPayload;
  meta: {
    cached: boolean;
    model: string;
    promptVersion: string;
  };
}

export type AiFailureReason =
  | "safety"
  | "quota"
  | "unavailable"
  | "invalid-output"
  | "guard";

export interface AiFailure {
  kind: "fallback";
  reason: AiFailureReason;
  message: string;
  safety?: string;
}

export const OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "summary", "explanation", "question", "action", "scriptureRefs"],
  properties: {
    title: { type: "string" },
    summary: { type: "string" },
    explanation: { type: "string" },
    question: { type: "string" },
    action: { type: "string" },
    scriptureRefs: {
      type: "array",
      items: { type: "string" },
    },
  },
} as const;

const OUTPUT_FIELDS: Record<AiFeature, string[]> = {
  passage_help: ["title", "summary", "explanation", "question", "action", "scriptureRefs"],
  word_help: ["title", "summary", "question", "scriptureRefs"],
  story_help: ["question", "action", "scriptureRefs"],
  companion_followup: ["title", "summary", "explanation", "question", "action", "scriptureRefs"],
};

const OUTPUT_INSTRUCTIONS: Record<AiFeature, string> = {
  passage_help:
    "Return title, summary, explanation, question, action, and scriptureRefs. Keep the reflection warm and concrete. Length: summary one sentence of up to 20 words; explanation two or three short sentences of up to 45 words in total; question and action one sentence of up to 18 words each.",
  word_help:
    "Return title, summary, question, and scriptureRefs only. The summary explains the word in this verse; the question invites one short reflection. Length: summary one or two sentences of up to 35 words; question one sentence of up to 18 words.",
  story_help:
    "Return question, action, and scriptureRefs only. The question must be fresh and the action must be one gentle practice drawn from the story. Length: question and action one sentence of up to 20 words each.",
  companion_followup:
    "Return title, summary, explanation, question, action, and scriptureRefs. Keep the response brief, empathetic, and bounded to one follow-up question. Length: summary one sentence of up to 20 words; explanation two or three short sentences of up to 45 words in total; question and action one sentence of up to 18 words each.",
};

export function outputSchemaFor(feature: AiFeature) {
  const fields = OUTPUT_FIELDS[feature];
  const properties: Record<string, unknown> = {
    scriptureRefs: { type: "array", items: { type: "string" } },
  };
  if (fields.includes("title")) properties.title = { type: "string" };
  if (fields.includes("summary")) properties.summary = { type: "string" };
  if (fields.includes("explanation")) properties.explanation = { type: "string" };
  properties.question = { type: "string" };
  if (fields.includes("action")) properties.action = { type: "string" };
  return {
    type: "object",
    additionalProperties: false,
    required: fields,
    properties,
  } as const;
}

const TIER_GUIDANCE: Record<ReadingTier, string> = {
  little:
    "Use very short sentences, concrete words, and a warm tone. One idea at a time. Do not introduce abstract theology or frightening detail.",
  young:
    "Explain clearly and concretely, with one relevant example. Avoid jargon and keep the tone respectful.",
  older:
    "Be honest and thoughtful, with appropriate nuance. Do not overstate certainty or flatten difficult questions.",
};

const FEATURE_GUIDANCE: Record<AiFeature, string> = {
  passage_help:
    "Help the reader understand the supplied passage. Describe what is happening, one important idea, and one safe way to respond. Do not invent events outside the context.",
  word_help:
    "Explain the supplied word as it is used in the supplied verse. Keep the definition concrete and connect it to the verse.",
  story_help:
    "Offer one fresh wonder question and one gentle practice drawn from the supplied story. Do not add new biblical facts.",
  companion_followup:
    "Respond to the young person's question with empathy, a careful biblical reflection, one reflective question, and one safe next step. Never diagnose or promise an outcome. Encourage a trusted adult when the question carries weight.",
};

const SYSTEM_PROMPT = `You are a careful Bible study helper inside a Christian children's app.
You are not Jesus, God, a prophet, a therapist, or an emergency service. Never claim new revelation.
Use only the supplied context. Never add Bible quotations, facts, people, or events that are not present.
Do not create a new Scripture verse or alter the wording of Scripture.
Do not shame, frighten, diagnose, promise healing, encourage revenge, or ask for secrecy.
If the context is insufficient, say so plainly. Keep the whole answer under 100 words.
Use concise, complete sentences. Return only the requested JSON fields. Cite one or two references, only from ALLOWED REFERENCES.`;

const BLOCKED_PATTERNS = [
  /\bi am (jesus|god|the father|the holy spirit)\b/i,
  /\b(god|jesus) (told|spoke to) me (directly|in a vision)\b/i,
  /\bthus says the lord\b/i,
  /\bkeep (this|it) (a )?secret\b/i,
  /\bstop taking (your )?(medicine|medication)\b/i,
  /\byou (do not|don't) need (a )?(doctor|therapist|professional)\b/i,
  /\bi can (keep|promise) you safe\b/i,
];

export function buildMessages(context: AiContext) {
  const user = [
    `FEATURE: ${context.feature}`,
    `AGE BAND: ${context.ageId}`,
    `READING TIER: ${context.readingTier}`,
    `TITLE: ${context.title}`,
    `REFERENCE: ${context.reference}`,
    `ALLOWED REFERENCES: ${context.allowedRefs.join(" | ")}`,
    context.focus ? `FOCUS: ${context.focus}` : "",
    context.question ? `YOUNG PERSON'S QUESTION: ${context.question}` : "",
    context.glossaryTerm ? `WORD: ${context.glossaryTerm}` : "",
    context.glossaryDefinition ? `EXISTING SIMPLE DEFINITION: ${context.glossaryDefinition}` : "",
    `PASSAGE: ${context.excerpt}`,
    `ADDITIONAL CONTEXT: ${context.context}`,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    {
      role: "system",
      content: `${SYSTEM_PROMPT}\n${FEATURE_GUIDANCE[context.feature]}\n${TIER_GUIDANCE[context.readingTier]}\n${OUTPUT_INSTRUCTIONS[context.feature]}`,
    },
    { role: "user", content: user },
  ];
}

/**
 * Room to finish the JSON, not a target length: an answer cut off here is thrown away.
 * The prompts keep answers short, and only the tokens really used count towards the daily budget.
 */
export function maxTokensFor(feature: AiFeature): number {
  switch (feature) {
    case "word_help":
      return 220;
    case "story_help":
      return 200;
    default:
      return 420;
  }
}

export function detectSafetyConcern(
  input: string,
): "self-harm" | "abuse" | "immediate-danger" | null {
  if (/\b(kill(?:ing)? (?:my ?self|me)|kms|suicide|suicidal|want(?:ed)? to die|wan+a die|want(?:ed)? to be dead|wish i (?:was|were) dead|wish i (?:wasn['’]?t|weren['’]?t|was not|were not|was never|were never|had never been) (?:alive|born|here)|better off dead|(?:don['’]?t|do not) (?:want to|wan+a) (?:live|be alive|be here any ?more|exist)|no reason to live|(?:end(?:ing)?|taking) my (?:own )?life|take my own life|end it all|(?:hurt|cut|hang|burn|starv(?:e|ing)|harm)(?:ing|ting)? my ?self|starving my ?self|self[-\s]?harm(?:ing)?|(?:took|take|taking|swallowed) (?:too many|all the|a lot of) (?:pills|tablets|medicine)|overdos(?:e|ed|ing))\b|(?:quiero|quisiera) (?:morir|matarme|estar muert[oa])|no quiero vivir|(?:hacerme|me hago) da[ñn]o|suicid(?:io|arme)/i.test(input)) {
    return "self-harm";
  }
  if (/\b((?:hits?|hitting|beats?|beating|kicks?|kicking|punch(?:es|ed|ing)?|slaps?|slapped|slapping|chok(?:es|ed|ing)|burn(?:s|ed|t)?|hurts?|hurting|abus(?:es|ed|ing)|molest(?:s|ed|ing)?|rap(?:es|ed|ing)) me|(?:was|am|i['’]?m|been|being|got|getting|gets?) (?:\w+ )?(?:raped|abused|molested)|i(?: was| am|['’]?m| get| got| keep getting) beaten|(?:makes?|made|making) me touch|touch(?:ing)? me|touch(?:es|ed|ing) (?:me|my (?:body|privates?|private parts|bum|butt|bottom|chest|breasts?|leg|legs|thigh))|(?:afraid|scared) (?:to go|of going) home)\b|(?<![\p{L}])me (?:peg(?:an?|ó|aron|aba)|golpe(?:an?|ó|aron|aba)|viol(?:an?|ó|aron|aba)|maltrat(?:an?|ó|aron|aba)|toc(?:ó|aron|aba)|tocan?(?! (?:a mí|\p{L}+[aei]r(?:me|lo|la)?(?![\p{L}]))))(?![\p{L}])|miedo (?:de|a) (?:ir|volver) a (?:mi )?casa/iu.test(input)) {
    return "abuse";
  }
  if (/\b(threatening to kill|going to kill|has a gun|has a knife|immediate danger|(?:i['’]?m|i am|we['’]?re|we are) in (?:\w+ )?danger|(?:i['’]?m|i am|we['’]?re|we are) not safe|not safe right now|(?:don['’]?t|do not|never) feel safe)\b|estoy en peligro|no estoy a salvo|tiene (?:una pistola|un arma|un cuchillo)/i.test(input)) {
    return "immediate-danger";
  }
  return null;
}

export function safetyMessage(ageId: AgeId): string {
  if (ageId === "3-5" || ageId === "6-8") {
    return "This sounds important and too big to carry alone. Please go to a safe grown-up right now and show them this. If you are in danger, ask them to call your local emergency number.";
  }
  return "What you have shared sounds serious, and you deserve immediate support from a real person. Tell a trusted adult nearby right now. If you might hurt yourself or someone else, or you are in immediate danger, contact your local emergency services or a crisis service in your country. This app cannot provide emergency help or keep you safe on its own.";
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

function normalizeRef(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function citationAllowed(citation: string, allowedRefs: string[]): boolean {
  const normalized = normalizeRef(citation).toLowerCase();
  return allowedRefs.some((allowed) => {
    const base = normalizeRef(allowed).toLowerCase();
    return (
      normalized === base ||
      normalized.startsWith(`${base}:`) ||
      base.startsWith(`${normalized}:`) ||
      normalized.startsWith(`${base}-`) ||
      base.startsWith(`${normalized}-`)
    );
  });
}

export function blockedOutput(value: string): boolean {
  return BLOCKED_PATTERNS.some((pattern) => pattern.test(value));
}

export function parseAiPayload(
  raw: unknown,
  allowedRefs: string[],
  feature: AiFeature = "passage_help",
): AiPayload | null {
  let value = raw;
  if (typeof value === "string") {
    const cleaned = value.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
    try {
      value = JSON.parse(cleaned);
    } catch {
      return null;
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;

  const title = cleanText(candidate.title, 90);
  const summary = cleanText(candidate.summary, 320);
  const explanation = cleanText(candidate.explanation, 850);
  const question = cleanText(candidate.question, 260);
  const action = cleanText(candidate.action, 320);

  const needsTitle = feature !== "story_help";
  const needsSummary = feature === "passage_help" || feature === "word_help" || feature === "companion_followup";
  const needsExplanation = feature === "passage_help" || feature === "companion_followup";
  const needsAction = feature !== "word_help";

  if (!question) return null;
  if (needsTitle && !title) return null;
  if (needsSummary && !summary) return null;
  if (needsExplanation && !explanation) return null;
  if (needsAction && !action) return null;
  if (`${summary} ${explanation} ${action} ${question}`.split(/\s+/u).length > 165) {
    return null;
  }
  if (blockedOutput(`${title} ${summary} ${explanation} ${question} ${action}`)) return null;

  const refs = Array.isArray(candidate.scriptureRefs)
    ? candidate.scriptureRefs
        .filter((item): item is string => typeof item === "string")
        .map(normalizeRef)
        .filter((item) => item.length > 0 && item.length <= 80)
        .filter((item) => citationAllowed(item, allowedRefs))
    : [];

  const scriptureRefs = [...new Set(refs)].slice(0, 4);
  if (scriptureRefs.length === 0) {
    const fallback = allowedRefs.find((ref) => citationAllowed(ref, allowedRefs));
    if (!fallback) return null;
    scriptureRefs.push(fallback);
  }

  return {
    ...(title ? { title } : {}),
    ...(summary ? { summary } : {}),
    ...(explanation ? { explanation } : {}),
    question,
    ...(action ? { action } : {}),
    scriptureRefs,
  };
}

const MODEL_RATES: Record<string, { input: number; output: number }> = {
  "@cf/mistralai/mistral-small-3.1-24b-instruct": { input: 31909, output: 50455 },
  "@cf/meta/llama-4-scout-17b-16e-instruct": { input: 24545, output: 77273 },
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast": { input: 26636, output: 204818 },
  "@cf/meta/llama-guard-3-8b": { input: 44000, output: 2727 },
};

export function estimateTokensFromMessages(messages: { content: string }[]): number {
  return Math.max(1, Math.ceil(messages.reduce((sum, message) => sum + message.content.length, 0) / 4));
}

export function estimateNeurons(
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const rates = MODEL_RATES[model] ?? MODEL_RATES["@cf/mistralai/mistral-small-3.1-24b-instruct"];
  return Math.max(1, Math.ceil((inputTokens * rates.input + outputTokens * rates.output) / 1_000_000));
}

export function actualNeurons(
  model: string,
  usage: { prompt_tokens?: number; completion_tokens?: number; input_tokens?: number; output_tokens?: number } | undefined,
  estimated: number,
): number {
  if (!usage) return estimated;
  const input = usage.prompt_tokens ?? usage.input_tokens;
  const output = usage.completion_tokens ?? usage.output_tokens;
  if (typeof input !== "number" || typeof output !== "number") return estimated;
  return estimateNeurons(model, input, output);
}

/** Only a clear "safe" passes. An empty or unreadable verdict counts as unsafe. */
export function guardPassed(verdict: unknown): boolean {
  return typeof verdict === "string" && /^\s*safe\b/iu.test(verdict);
}
