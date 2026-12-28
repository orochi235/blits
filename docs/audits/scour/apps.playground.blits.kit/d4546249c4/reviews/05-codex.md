## An idle offset using Mean makes picked-subject and history reads fail
- where: apps/playground/src/blits/playerColumns.ts:30 (copied)
- scenario: Select Mean for Offset in the rules panel and pick a subject before an offset voice starts, or use a composition with only color or glow voices. The vector channel has no rest and the probe omits offset. Spreading the missing field throws, so the picked subject loses its sample and Read Back returns an error for the same valid pose.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/Inspector.tsx
- size: function
- cause: unconditional copy of a channel that can be absent
- confidence: sure

## Owner groups silently discard span settings that their declared type accepts
- where: apps/playground/src/blits/cueGroups.ts:64 (groupSpecOf)
- scenario: A typed composition sets a group's kind to `owner` and gives it `span: { duration: 500 }`, which the shared Group type allows. Playback drops the duration and cues a plain owner. Saving and reopening the same composition fails because the loader requires an owner to have no span settings.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/composition.ts, apps/playground/src/blits/groupEdits.ts, apps/playground/src/app/GroupPanel.tsx
- size: design
- cause: owner and span share one type with an optional span settings field
- confidence: sure

## The rule types accept settings that playback and saved compositions interpret differently
- where: apps/playground/src/blits/kit.ts:85 (NumberRuleSpec), apps/playground/src/blits/kit.ts:137 (Rules)
- scenario: A typed composition preset can set `opacity: { rule: 'angle' }` or `turn: { rule: 'mean', bounds: [0, 1] }`. The first plays opacity as a wrapping rotation and the second silently ignores the bounds. The import validator rejects both settings when the same composition is saved and reopened, and the rules panel cannot author either combination.
- evidence: read
- severity: low
- fix: apps/playground/src/app/RulesPanel.tsx, apps/playground/src/blits/load.ts
- size: design
- cause: the shared numeric spec does not encode channel-specific rules or which rules accept bounds
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts
apps/playground/src/blits/writes.ts

<!-- done: 3 findings, files read: 7 -->
