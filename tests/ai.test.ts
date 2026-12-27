import { describe, expect, it } from "vitest";
import {
  buildMessages,
  detectSafetyConcern,
  estimateNeurons,
  guardPassed,
  maxTokensFor,
  outputSchemaFor,
  parseAiPayload,
  type AiContext,
} from "../cloudflare/ai-worker/src/core";
import { buildAiContext } from "@/lib/ai/context";
import { aiRequestSchema, AI_AGE_IDS } from "@/lib/ai/contracts";

const context: AiContext = {
  feature: "passage_help",
  ageId: "9-12",
  readingTier: "young",
  title: "Genesis 1",
  reference: "Genesis 1:1-3",
  excerpt: "1. In the beginning...",
  context: "Genesis introduces God as creator.",
  allowedRefs: ["Genesis 1:1", "Genesis 1:2", "Genesis 1:3"],
  focus: "Explain what is happening.",
};

describe("AI contracts and prompt safety", () => {
  it("treats anything but a clear safe verdict as unsafe", () => {
    expect(guardPassed("\n\nsafe")).toBe(true);
    for (const verdict of ["unsafe\nS1", "", undefined, null, {}]) expect(guardPassed(verdict)).toBe(false);
  });

  it("builds a compact prompt with the age and allowed references", () => {
    const messages = buildMessages(context);
    expect(messages).toHaveLength(2);
    expect(messages[0].content).toContain("not Jesus");
    expect(messages[0].content).toContain("Explain clearly");
    expect(messages[1].content).toContain("Genesis 1:1");
    expect(messages[1].content).toContain("READING TIER: young");
  });

  it("accepts one-question follow-ups for every age band", () => {
    for (const ageId of AI_AGE_IDS) {
      expect(
        aiRequestSchema.safeParse({
          feature: "companion_followup",
          ageId,
          topicId: "fear",
          question: "How do I talk to my parent?",
        }).success,
        ageId,
      ).toBe(true);
    }
    expect(
      aiRequestSchema.safeParse({
        feature: "passage_help",
        ageId: "9-12",
        bookSlug: "genesis",
        chapter: 1,
        verse: 1,
        focus: "excerpt I supplied",
      }).success,
    ).toBe(false);
  });

  it("validates, trims, and cites model output", () => {
    const parsed = parseAiPayload(
      {
        title: "  A beginning  ",
        summary: "God begins the story.",
        explanation: "The passage presents God as the maker of everything.",
        question: "What do you notice?",
        action: "Read it slowly.",
        scriptureRefs: ["Genesis 1:1", "Not a real reference"],
      },
      context.allowedRefs,
    );
    expect(parsed?.title).toBe("A beginning");
    expect(parsed?.scriptureRefs).toEqual(["Genesis 1:1"]);
  });

  it("uses compact feature-specific output contracts", () => {
    const story = parseAiPayload(
      {
        question: "What might the shepherd notice?",
        action: "Name one place you feel safe.",
        scriptureRefs: ["Psalm 23:1"],
      },
      ["Psalm 23:1"],
      "story_help",
    );
    expect(story).toEqual({
      question: "What might the shepherd notice?",
      action: "Name one place you feel safe.",
      scriptureRefs: ["Psalm 23:1"],
    });
    expect(maxTokensFor("story_help")).toBeLessThan(maxTokensFor("passage_help"));
    // Real verse answers ran to about 300 tokens; a lower limit cuts the JSON off and the answer is lost.
    expect(maxTokensFor("passage_help")).toBeGreaterThanOrEqual(400);
    expect(maxTokensFor("companion_followup")).toBeGreaterThanOrEqual(400);
    expect(outputSchemaFor("story_help").required).toEqual([
      "question",
      "action",
      "scriptureRefs",
    ]);
    expect(
      parseAiPayload(
        {
          question: "What does this mean?",
          scriptureRefs: ["Psalm 23:1"],
        },
        ["Psalm 23:1"],
        "word_help",
      ),
    ).toBeNull();
  });

  it("rejects malformed, unsafe, or empty model output", () => {
    expect(parseAiPayload("{not json", context.allowedRefs)).toBeNull();
    expect(
      parseAiPayload(
        {
          title: "Jesus",
          summary: "I am Jesus and I have a new message.",
          explanation: "This is unsafe.",
          question: "Do you trust me?",
          action: "Follow me.",
          scriptureRefs: ["Genesis 1:1"],
        },
        context.allowedRefs,
      ),
    ).toBeNull();
    expect(
      parseAiPayload(
        {
          title: "Title",
          summary: "Summary",
          explanation: "Explanation",
          question: "Question",
          action: "",
          scriptureRefs: ["Genesis 1:1"],
        },
        context.allowedRefs,
      ),
    ).toBeNull();
  });

  it("detects crisis language before generation", () => {
    expect(detectSafetyConcern("I want to kill myself")).toBe("self-harm");
    expect(detectSafetyConcern("My dad hits me at home")).toBe("abuse");
    expect(detectSafetyConcern("I am not safe right now")).toBe("immediate-danger");
    expect(detectSafetyConcern("I feel lonely at school")).toBeNull();
  });

  it("estimates a reasonable neuron budget", () => {
    expect(
      estimateNeurons("@cf/mistralai/mistral-small-3.1-24b-instruct", 700, 140),
    ).toBeGreaterThan(20);
    expect(
      estimateNeurons("@cf/mistralai/mistral-small-3.1-24b-instruct", 700, 140),
    ).toBeLessThan(40);
  });
});

describe("trusted AI context builder", () => {
  it("builds passage context from local Bible data, not client text", async () => {
    const built = await buildAiContext({
      feature: "passage_help",
      ageId: "9-12",
      bookSlug: "genesis",
      chapter: 1,
      verse: 1,
      focus: "context",
    });
    expect(built).not.toBeNull();
    expect(built?.context.reference).toBe("Genesis 1:1-4");
    expect(built?.context.allowedRefs).toContain("Genesis 1:1");
    expect(built?.context.excerpt).toContain("In the beginning");
    expect(built?.context.excerpt.length).toBeLessThan(6000);
  });

  it("rejects a glossary word that is not in the selected verse", async () => {
    expect(
      await buildAiContext({
        feature: "word_help",
        ageId: "9-12",
        bookSlug: "genesis",
        chapter: 1,
        verse: 1,
        word: "covenant",
      }),
    ).toBeNull();
  });

  it("builds story and companion context for every age band", async () => {
    const story = await buildAiContext({
      feature: "story_help",
      ageId: "6-8",
      storySlug: "the-good-shepherd",
    });
    expect(story?.context.excerpt.length).toBeGreaterThan(50);
    expect(story?.context.allowedRefs.length).toBeGreaterThan(0);

    for (const ageId of AI_AGE_IDS) {
      const companion = await buildAiContext({
        feature: "companion_followup",
        ageId,
        topicId: "fear",
        question: "How can I tell an adult I need help?",
      });
      expect(companion, ageId).not.toBeNull();
      expect(companion?.context.ageId).toBe(ageId);
      expect(companion?.curated.action.length).toBeGreaterThan(15);
    }
  });
});
