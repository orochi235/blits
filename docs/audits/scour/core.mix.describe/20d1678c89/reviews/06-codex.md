## A host role can appear to share a blend's fold group
- where: src/engine/mix/describe.ts:86 (outlineOf)
- scenario: Cue a blend, read its members' reported role (for example `blend:1`), then cue a regular voice with that same role string. The outline reports one role for all these voices, although the fold puts the blend and the regular voice in distinct groups. A graph using the outline needs distinct group identities.
- evidence: read
- severity: low
- fix: src/types/outline.ts, src/engine/mix/mixer.ts, src/engine/mix/signals/blend.ts
- size: design
- cause: generated display role collides with host role strings
- confidence: sure

## Files read

src/engine/mix/describe.ts

<!-- done: 1 findings, files read: 1 -->
