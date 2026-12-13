import { z } from "zod";

export const AI_AGE_IDS = ["3-5", "6-8", "9-12", "13-15", "16-18"] as const;
export const AI_FEATURES = ["passage_help", "word_help", "story_help", "companion_followup"] as const;

const ageIdSchema = z.enum(AI_AGE_IDS);
const slugSchema = z.string().min(2).max(40).regex(/^[a-z0-9-]+$/u);
const chapterSchema = z.number().int().min(1).max(200);
const verseSchema = z.number().int().min(1).max(200);

export const aiRequestSchema = z.discriminatedUnion("feature", [
  z.object({
    feature: z.literal("passage_help"),
    ageId: ageIdSchema,
    bookSlug: slugSchema,
    chapter: chapterSchema,
    verse: verseSchema,
    focus: z.enum(["context", "meaning", "apply"]),
  }),
  z.object({
    feature: z.literal("word_help"),
    ageId: ageIdSchema,
    bookSlug: slugSchema,
    chapter: chapterSchema,
    verse: verseSchema,
    word: z.string().min(2).max(50).regex(/^[a-zA-Z' -]+$/u),
  }),
  z.object({
    feature: z.literal("story_help"),
    ageId: ageIdSchema,
    storySlug: slugSchema,
  }),
  z.object({
    feature: z.literal("companion_followup"),
    ageId: ageIdSchema,
    topicId: z.string().min(2).max(40),
    question: z.string().trim().min(2).max(240),
  }),
]);

export type AiRequest = z.infer<typeof aiRequestSchema>;

export const aiPayloadSchema = z.object({
  title: z.string().min(1).max(120).optional(),
  summary: z.string().min(1).max(400).optional(),
  explanation: z.string().min(1).max(1000).optional(),
  question: z.string().min(1).max(300),
  action: z.string().min(1).max(400).optional(),
  scriptureRefs: z.array(z.string().min(1).max(100)).min(1).max(4),
});

export type AiPayload = z.infer<typeof aiPayloadSchema>;

export type AiFallbackReason =
  | "safety"
  | "quota"
  | "unavailable"
  | "invalid-output"
  | "guard";

export interface AiCuratedFallback {
  title: string;
  summary: string;
  question: string;
  action: string;
}

export type AiApiResponse =
  | {
      kind: "ai";
      data: AiPayload;
      meta: { cached: boolean; model: string; promptVersion: string };
    }
  | {
      kind: "fallback";
      reason: AiFallbackReason;
      message: string;
      safety?: string;
      curated: AiCuratedFallback;
    };

export const aiWorkerResponseSchema = z.union([
  z.object({
    kind: z.literal("ai"),
    data: aiPayloadSchema,
    meta: z.object({
      cached: z.boolean(),
      model: z.string(),
      promptVersion: z.string(),
    }),
  }),
  z.object({
    kind: z.literal("fallback"),
    reason: z.enum(["safety", "quota", "unavailable", "invalid-output", "guard"]),
    message: z.string(),
    safety: z.string().optional(),
  }),
]);

export type AiWorkerResponse = z.infer<typeof aiWorkerResponseSchema>;

export interface AiWorkerContext {
  feature: (typeof AI_FEATURES)[number];
  ageId: (typeof AI_AGE_IDS)[number];
  readingTier: "little" | "young" | "older";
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
