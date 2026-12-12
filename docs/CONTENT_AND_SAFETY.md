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

## Editorial workflow

Every new or revised item should move through:

1. **Draft** — author identifies age bands, Scripture references, sensitive themes, and practical action.
2. **Theological review** — checks exegesis, translation use, denominational framing, and avoids adding to Scripture.
3. **Child-development review** — checks emotional load, vocabulary, and age suitability.
4. **Safeguarding review** — checks crisis routing, grooming risk, secrecy, and adult dependence.
5. **Approval** — named reviewer and date recorded outside the runtime content.
6. **Publication** — versioned content release with automated completeness tests.
7. **Retirement** — corrections remain auditable.

No contributor should self-approve a story, crisis response, or safety policy change.

## Scripture rules

- Quoted text must come from a licensed translation or documented public-domain source.
- Translation, reference, and copyright attribution must be displayed.
- Reflection and application must be visually and editorially distinct from Bible text.
- The current pilot uses the World English Bible (public domain) and only 12 selected passages.
- A full Bible reader requires translation licensing, chapter integrity checks, and a separate reader architecture.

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
- [ ] Translation licence and attribution
- [ ] Illustration and audio rights
- [ ] Crisis-resource review by territory
- [ ] Accessibility audit
- [ ] Child/family usability testing with consent
- [ ] Full content inventory approved for each age band
