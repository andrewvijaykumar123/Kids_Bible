# Kids Bible experience system

**North star:** a living illustrated storybook. Light, path, and layered paper connect the journey from wonder to Scripture to a faithful next step.

## Design principles

1. **One focal moment per screen.** Illustration and type lead; supporting cards stay quiet.
2. **Motion explains place.** Shared artwork means continuity. Directional page turns mean movement. A single completion light means progress.
3. **Calm is part of safety.** Companion, safeguarding, parent, offline, and error surfaces never use theatrical motion.
4. **Age changes intensity, not the brand.** The same world becomes softer for little explorers and more restrained for older teens.
5. **Motion is optional.** Every interaction remains usable and understandable with reduced motion, keyboard input, or no View Transition support.

## Tokens

Motion tokens live in `src/lib/motion.ts` and are mirrored as CSS custom properties in `src/styles/experience.css`.

| Token | CSS | Use |
|---|---|---|
| Instant | `--motion-instant` | Press and icon feedback |
| Fast | `--motion-fast` | Hover, selection, small panels |
| Standard | `--motion-standard` | Cards, accordions, local state |
| Scene | `--motion-scene` | Routes and shared artwork |
| Celebration | `MOTION.celebration` | One-time completion light |

Use transform and opacity. Do not animate layout dimensions, filters, or large shadows on long-running scenes.

## Shared primitives

`src/components/motion.tsx` provides:

- `MotionProvider`: reduced-motion defaults and shared easing.
- `PageTransition`: stable route entrance beneath the application shell.
- `Reveal`: one-time section entrance.
- `Stagger` / `StaggerItem`: short grouped entrances.
- `ScrollProgress`: the thin gold reading-progress line.

`src/components/story-artwork.tsx` adds pointer depth only on fine-pointer devices and only for priority scenes. It does not run on touch or reduced motion.

## Signature interactions

- **Story World Portal:** `ViewTransition` shares the artwork name between story cards and the reader. The name comes from `storyTransitionName()`.
- **Living page turn:** the reader tracks forward/back direction and applies a short paper rotation through Motion.
- **Living navigation:** active rail and mobile navigation surfaces use shared layout motion.
- **Light the path:** story completion reveals a single expanding light ring.
- **Scripture illumination:** selected promises crossfade while theme filtering keeps spatial continuity.
- **Age worlds:** onboarding copy and mini-landscape transition as the age path changes.
- **Time-aware Today:** presentation follows local morning, afternoon, or evening without changing reading contrast.

## Responsive expectations

- Mobile: one-column reading, full-width artwork, floating bottom navigation from 600px, 44–48px targets.
- Tablet: two columns where content remains readable; floating pill navigation.
- Desktop: persistent rail, balanced illustration/read split.
- Wide and TV: additional whitespace and larger controls, never an unbounded text measure.
- Short landscape: compact header, shorter illustration frames, controls kept in view.

Validate 320, 390, 768, 1024, 1440, 1920, and 2560px; mobile landscape; 200% zoom; large text; reduced motion; keyboard and coarse pointer.

## Accessibility guardrails

- Keep essential information outside motion.
- Respect `prefers-reduced-motion`; CSS disables ambient and View Transition movement.
- Do not use typewriter output for Scripture or Companion guidance.
- Keep focus visible on every themed surface.
- Never require a swipe; buttons and keyboard navigation are always present.
- Do not add flashing, repeated confetti, autoplaying sound, or motion that blocks reading.

## Adding a new animated surface

1. Start with CSS tokens for hover, press, and simple entrances.
2. Use `Reveal` for one section entrance, not every child.
3. Use `ViewTransition` only where the same object genuinely continues across routes.
4. Add a reduced-motion fallback and keyboard path.
5. Test mobile overflow, 200% zoom, and a mid-range device before merging.

## Validation

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Motion tests cover token ordering, easing validity, safe transition names, and directional page offsets.
