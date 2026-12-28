## Mean offset makes picked-subject and historical reads fail when no voice writes offset
- where: apps/playground/src/blits/playerColumns.ts:30 (copied)
- scenario: Choose mean for offset and play a scale-only score, or read an instant before the first offset voice starts. A mean channel has no rest, so the pose omits offset. Spreading it throws and the player skips the picked subject's sample. The same helper makes project-back show an error. Both reads should preserve the available channels and leave offset absent.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/playerColumns.ts
- size: line
- cause: unconditional spread of a rest-free channel
- confidence: sure

## The rule types accept bounds that the mixer silently discards and the loader refuses
- where: apps/playground/src/blits/kit.ts:157 (numberChannel)
- scenario: An authored TypeScript composition sets turn to { rule: 'angle', bounds: [-180, 180] } or opacity to { rule: 'mean', bounds: [0, 1] }. Both typecheck as Rules, but the channel constructor drops the bounds and load.ts rejects the saved rule. The rule variants should disallow bounds where they have no effect.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/kit.ts, apps/playground/src/app/RulesPanel.tsx
- size: design
- cause: bounds declared on every rule variant
- confidence: sure

## Non-rotation channels can be authored with the angle rule despite the editor and loader excluding it
- where: apps/playground/src/blits/kit.ts:137 (Rules)
- scenario: A TypeScript composition can set scale to { rule: 'angle' }, so kitOf folds and interpolates scale as a rotation. The scale picker excludes that rule and the loader rejects the same composition's serialized scale rule. The rule type should enforce the same channel restriction.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/kit.ts
- size: design
- cause: unrestricted rule type on scalar channels
- confidence: sure

## Trace ahead can entirely miss a visible pose on the mix's grid
- where: apps/playground/src/blits/readBack.ts:35 (traceAhead)
- scenario: Set a 20 ms grid in the debug panel, put a one-cell glow pulse between 20 and 40 ms, and read 10 seconds ahead from 0. The trace requests a sampling grid of about 41.7 ms, so it skips the cell even though the mix plays it. The engine already traces a mix's grid boundaries when no grid override is supplied. The readout should show those held poses for a gridded mix.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/readBack.ts
- size: function
- cause: unconditional sampling-grid override
- confidence: sure

## Aliased scratch columns can silently corrupt a successful pull
- where: apps/playground/src/blits/playerColumns.ts:62 (tryPull)
- scenario: Pass separate output columns and reuse one Float64Array as the scale and glow scratch columns. The scratch buffer differs from every output buffer, so the wrapper passes it to pull. The engine supports aliased destinations by leaving the last column's values in the overlapping region, so the wrapper copies glow into both output channels and reports success. The optional staging buffer should preserve the same frame as a pull without scratch.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/playerColumns.ts
- size: function
- cause: alias check only compares scratch against output
- confidence: sure

## The blend guide describes solos as ordinary cues although they use a muted blend
- where: apps/playground/src/blits/cueBlend.ts:35 (cueBlend)
- scenario: Follow the playground README's description of a blend solo as ordinary voices of one role, using the selected voice's share as its weight and silencing the siblings. In the playground every sibling is still a blend member with its original selector share and a muted pose contribution. An ordinary cue at zero weight gives a patch that reads its setting a different weight. The guide should describe the actual solo cue so readers can reproduce its behavior.
- evidence: read
- severity: low
- fix: apps/playground/README.md
- size: line
- cause: solo documentation predates muted blend members
- confidence: sure


## Files read

apps/playground/src/blits/cueBlend.ts
apps/playground/src/blits/cueGroups.ts
apps/playground/src/blits/fit.ts
apps/playground/src/blits/kit.ts
apps/playground/src/blits/playerColumns.ts
apps/playground/src/blits/readBack.ts
apps/playground/src/blits/writes.ts

<!-- done: 6 findings, files read: 7 -->
