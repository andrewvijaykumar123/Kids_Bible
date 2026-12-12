# Content and safeguarding policy

## Non-negotiable principle

The app points children toward Jesus. It must never present an AI persona as Jesus, imply new divine revelation, or replace parents, pastors, safeguarding professionals, or emergency services.

## Age paths

| Age | Reading tier | Content posture |
|---|---|---|
| 3–5 | little | Caregiver co-use, short sentences, concrete feelings, no open text input |
| 6–8 | little | Read-along, gentle choices, one practical action |
| 9–12 | young | Context, real-life scenarios, boundaries, trusted adults |
| 13–15 | older | Honest questions, identity, relationships, mental-health awareness |
| 16–18 | older | Nuance, sources, doubt, purpose, autonomy with safeguards |

Reading tier is currently derived from age. A future accessibility setting should allow reading level independent of age.

The complete Bible reader does **not** rewrite Scripture into a child-level paraphrase. The WEB text is shown in full. Age adaptation is delivered through read-aloud, typography, plain-language book introductions, a glossary, discussion prompts, content notes, and a caregiver co-reading mode for ages 3–8. Any future simplified translation must be separately licensed and reviewed.

## Editorial workflow

Every new or revised item should move through:

1. **Draft** — author identifies age bands, Scripture references, sensitive themes, and practical action.
2. **Theological review** — checks exegesis, translation use, denominational framing, and avoids adding to Scripture.
3. **Child-development review** — checks emotional load, vocabulary, and age suitability.
4. **Safeguarding review** — checks crisis routing, grooming risk, secrecy, and adult dependence.
5. **Bible-reader review** — checks book introductions, glossary wording, content notes, and caregiver prompts against the displayed WEB text.
6. **Approval** — named reviewer and date recorded outside the runtime content.
7. **Publication** — versioned content release with automated completeness tests.
8. **Retirement** — corrections remain auditable.

No contributor should self-approve a story, crisis response, or safety policy change.

## Scripture rules

- Quoted text must come from a licensed translation or documented public-domain source.
- Translation, reference, and copyright attribution must be displayed.
- Reflection and application must be visually and editorially distinct from Bible text.
- The complete reader uses the **World English Bible (WEB), 2020 stable text**, which is public domain. The current import contains all 66 books, 1,189 chapters, and 31,098 verse records. Four verse numbers are absent because the WEB follows its own versification (Luke 17:36; Acts 8:37, 15:34, 24:7); this is recorded in `public/bible-data/manifest.json`.
- The WEB is a modern translation but is **not a child-level translation**. The interface must not describe it as an “easy-read” or “children’s translation.”
- Ages 3–8 require caregiver co-reading. The reader must keep the “Grown-up & me” framing visible and should not imply that a young child can independently understand every chapter.
- Book-level content notes are a first warning, not a complete chapter-level maturity rating.
- All book introductions, glossary definitions, discussion prompts, and content notes require named theological and child-development review before public launch.

The source can be re-imported with `npm run import:bible` after downloading `eng-web_vpl.zip` from eBible.org and extracting `eng-web_vpl.txt`.

## Real-life guidance rules

Every response should include:

- honest acknowledgment without diagnosis
- one reflective question
- Scripture with a clear reference
- one safe, realistic next step
- optional prayer
- a trusted-adult path when the topic requires it

Avoid:

- promising that prayer will remove every difficulty
- blaming a child for doubt, sadness, or abuse
- claiming confidentiality the app cannot provide
- encouraging revenge, unsafe confrontation, or isolation
- shaming language about mental health, family, or doubt

## Crisis escalation

The classifier in `src/lib/safety.ts` recognises self-harm, abuse, and immediate-danger language. Any future free-text surface must:

1. Run classification before generation or retrieval.
2. Bypass ordinary devotional content when risk is detected.
3. Encourage an immediate trusted adult and local emergency/crisis contact.
4. Avoid promising secrecy or that the app can send help.
5. Surface localised services chosen by a safeguarding owner, not improvised by a model.

Current launch does not accept free text, so crisis routing is present as a defence-in-depth utility and test target, not as a complete country-specific resource service.

## Translation and cultural scope

The first release is English-only. Launching additional languages requires native-language theological review, local idiom checks, font support, and culturally appropriate illustration review—not machine translation alone.

Denominational differences should be acknowledged rather than hidden. Where families may differ, content should invite conversation with a parent or church leader.

## Required launch sign-off

- [ ] Named theological editor and statement of faith
- [ ] Named safeguarding lead and incident process
- [ ] Nation-specific legal/privacy review
- [ ] Translation licence and attribution (the WEB is public domain; future child-level translations are not)
- [ ] Full-Bible age guidance, book notes, glossary, and content-note review
- [ ] Illustration and audio rights
- [ ] Crisis-resource review by territory
- [ ] Accessibility audit
- [ ] Child/family usability testing with consent
- [ ] Full content inventory approved for each age band
