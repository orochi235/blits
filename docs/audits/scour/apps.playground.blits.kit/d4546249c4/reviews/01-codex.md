## A wave in a blend prevents the other members' solos from being cued
- where: apps/playground/src/blits/cueBlend.ts:44 (silent)
- scenario: Blend a turn wave with a keys voice → the full mix and the wave's solo can cue the blend, but the keys voice's solo submits the wave's original depth metadata with an empty writes list. The engine rejects the whole blend before cueing any of its members, so the keys solo is empty.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: silent patch retains wave metadata that requires channel writes
- confidence: sure

## Retargeting a blended motion throws when the live edit reaches a silent solo copy
- where: apps/playground/src/blits/cueBlend.ts:44 (silent)
- scenario: Blend a spring with a keys voice, pick a subject, and use the spring's live retarget control → the full mix is changed, then the edit reaches the spring's silent handle in the keys voice's solo. Spreading the motion patch discarded its prototype and motion methods, so that handle throws and interrupts the edit before the player finishes updating.
- evidence: read
- severity: medium
- fix: apps/playground/src/app/AimField.tsx
- size: function
- cause: live motion operations reach a silent patch without motion methods
- confidence: sure

## A nested span's placement priority overwrites its own budget priority
- where: apps/playground/src/blits/cueGroups.ts:191 (ready)
- scenario: Set a nested span's own priority to required and its placement hint to weak, then give it an over-budget child that cannot speed up → the engine receives weak as the nested span's budget priority too and allows an overrun where the required span would have cut the child short. Conversely, leaving the placement hint blank lets an explicit budget priority leak into the parent's child claim.
- evidence: read
- severity: medium
- fix: src/types/voice.ts, src/engine/time/spans.ts
- size: design
- cause: inner budget and outer placement share one spec field
- confidence: sure

## A failed in-place pull leaves part of the new frame in the output
- where: apps/playground/src/blits/playerColumns.ts:45 (tryPull)
- scenario: Pass the same columns as output and scratch, as the score sampler does, then pull two subjects where a value or channel fold throws on the second → the engine can write the first row before throwing. The helper reports the error with a partially updated output even though its contract promises the last frame.
- evidence: read
- severity: low
- fix:
- size: function
- cause: output and scratch can alias during incremental writes
- confidence: sure

## A valid tightly sized color output can fail after earlier columns were copied
- where: apps/playground/src/blits/playerColumns.ts:47 (tryPull)
- scenario: Give the helper a correctly sized output with four color numbers per subject for the default replace kit and omit scratch → the engine writes four numbers per subject into scratch, but the helper copies the entire maximum-width color array. The color copy raises a RangeError after offset, turn, and scale have already changed. The same output is large enough for the mix's pull.
- evidence: read
- severity: low
- fix:
- size: function
- cause: copying scratch capacity instead of the written column width
- confidence: sure

## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts

<!-- done: 5 findings, files read: 6 -->
