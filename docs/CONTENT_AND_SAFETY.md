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

### Age-language standards

These are editorial starting targets, not readability formulas. Every variant needs child-development and theological review.

| Age | Target | Language and story shape | Reflection and response | Avoid |
|---|---|---|---|---|
| 3–5 | 2 pages, ~100–160 words, 2–3 min co-read | 6–12 word sentences, concrete actions and feelings, repetition, gentle dialogue | One “I wonder…” question and one safe action | Abstract doctrine, frightening detail, shame, complex motives |
| 6–8 | 2–3 pages, ~180–300 words, 4–5 min read-along | 10–16 word sentences, clear sequence, cause and effect, words explained in context | Recall plus simple inference; home, school, or friendship action | Dense background, irony, moral pressure |
| 9–12 | 2–4 pages, ~350–550 words, 6–8 min | Cultural setting, motives, consequences, one or two defined terms | Open question, comparison of choices, realistic responsibility | Heroes and villains flattened, easy answers to suffering |
| 13–15 | 3–4 pages, ~550–800 words, 8–10 min | Honest tension around identity, relationships, doubt, power, and belonging; text distinguished from interpretation | Journaling or discussion, trusted-adult path where needed | Minimising pain, promising outcomes, shaming doubt |
| 16–18 | 3–5 pages, ~750–1,100 words, 9–12 min | Historical and literary context, theological nuance, ethics, justice, vocation, named interpretive differences | Sustained practice, passage comparison, discussion with a mature adult | Presenting disputed readings as settled, replacing church or professionals |

Each age variant must be written independently. Do not produce younger versions by deleting sentences from the oldest text. Each variant carries its own reading time, quiz, reflection, practice, and prayer. Optional key terms and content notes must be reviewed with the rest of the variant.

Do not invent dialogue and present it as Bible quotation. Do not imply that suffering is always caused by personal sin, that faith guarantees safety or success, or that children must remain in unsafe situations in order to be faithful.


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

## Adaptive quiz rules

The Bible Quest game is a local-first learning game, not a competitive public platform.

- Questions are written for each age band and reviewed like story content. Difficulty may adapt within a band; it must never expose content reserved for another band.
- Ages 3–8 receive no public leaderboard. Progress is personal: stars, personal best, and encouragement.
- Ages 9–15 may see a private, age-separated **device** leaderboard. No email is collected.
- Ages 16–18 may optionally add an email, stored only in this browser and never displayed. Enabling synced or public leaderboards later requires a separate consent, moderation, security, retention, and legal review.
- Scores never make the player lose points for trying again. Timers are not used for younger children, and hints explain rather than shame.
- The quiz stores only display name, age band, local mastery, points, and local leaderboard entries. It does not transmit profiles or scores.
- Every answer explanation must be theologically reviewed, distinguish Scripture from interpretation, and include a reference.
- Free-text names are length-limited and control-character stripped. A future public leaderboard needs moderation and abuse reporting before launch.


AI is an assistive layer, not a spiritual authority.

- The browser sends only an age band plus selected public content IDs, never a name, nickname, profile, IP address, or history.
- AI must never generate, alter, or paraphrase a Bible verse as if it were quoted Scripture. The UI displays exact WEB text from the content store; AI may cite only approved references.
- Ages 3–8 receive pre-written caregiver framing and no free-text input.
- Ages 9–15 receive fixed study questions, not open chat.
- Ages 16–18 may submit one 240-character follow-up per response. It is not retained and is not a conversation.
- Crisis, abuse, and immediate-danger language bypasses AI and returns a deterministic trusted-adult/emergency response.
- Every output passes schema, length, blocked-phrase, and citation allow-list checks. The 16–18 follow-up also passes Llama Guard.
- Prompt/response logging is disabled. Only non-content operational metadata may be retained.
- When context is insufficient, quota is exhausted, a check fails, or the provider is unavailable, the app returns pre-written guided content.
- AI must not diagnose, promise outcomes, claim new revelation, impersonate Jesus, encourage secrecy, or replace a trusted adult, pastor, or professional.
- Named theological and safeguarding review is required before scaling AI beyond the current pilot.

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

The classifier in `src/lib/safety.ts` recognises self-harm, abuse, and immediate-danger language. It runs in the Vercel route and again in the Cloudflare Worker. Any free-text surface must:

1. Run classification before generation or retrieval.
2. Bypass ordinary devotional content when risk is detected.
3. Encourage an immediate trusted adult and local emergency/crisis contact.
4. Avoid promising secrecy or that the app can send help.
5. Surface localised services chosen by a safeguarding owner, not improvised by a model.

This is implemented for the 16–18 follow-up: crisis language returns before any Workers AI call. Country-specific crisis resources still require a safeguarding owner.

## Group challenge safety

Group Challenge is optional, invite-only, and limited to ages 9–18. It must preserve
these boundaries:

- Guardians create and supervise groups; children never enter email addresses.
- Only an approved alias is visible to other group members. Full names, schools,
  locations, photos, and contact details are not collected.
- There is no public discovery, direct messaging, free-text profile, or global board.
- Ranked answer keys are held by the Worker until submission. The browser receives
  no score authority, and client-supplied points are rejected.
- Practice remains private and local. A ranked result is labelled as verified; a
  local result is never presented as verified.
- A guardian confirms supervision and the privacy notice before sign-in. The
  acknowledgement is versioned and included in export.
- Moderation reports are reviewed by a named owner; the report endpoint is not a
  substitute for an incident process.

## Translation and cultural scope

The first release is English-only. Launching additional languages requires native-language theological review, local idiom checks, font support, and culturally appropriate illustration review—not machine translation alone.

Denominational differences should be acknowledged rather than hidden. Where families may differ, content should invite conversation with a parent or church leader.

## Required launch sign-off

- [ ] Named theological editor and statement of faith
- [ ] Named safeguarding lead and incident process
- [ ] Nation-specific legal/privacy review
- [ ] Translation licence and attribution (the WEB is public domain; future child-level translations are not)
- [ ] Full-Bible age guidance, book notes, glossary, and content-note review
- [ ] Named review of AI prompts, outputs, model routing, and 16–18 follow-up safety
- [ ] AI quota, cache, crisis-bypass, citation, and data-processing tests
- [ ] Illustration and audio rights
- [ ] Crisis-resource review by territory
- [ ] Accessibility audit
- [ ] Child/family usability testing with consent
- [ ] Full content inventory approved for each age band
- [ ] Guardian consent, group privacy notice, moderation, export, and deletion procedures approved for every launch territory
