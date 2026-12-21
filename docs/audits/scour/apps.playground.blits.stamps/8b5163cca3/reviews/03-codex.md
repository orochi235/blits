## Score tracks ignore recorded slider moves
- where: apps/playground/src/blits/course.ts:110 (weighing), apps/playground/src/blits/course.ts:181 (tracing)
- scenario: Record the amount slider from 1 to 0 during the owner fade preset. Player playback applies the recorded value through Staging before its sync, so the group goes quiet. The score sampler compiles the levels at their initial values and never stages the moves, so its weight strip continues to show the group contributing and solo probes can show channels the move suppressed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: offline playback omits recorded level staging
- confidence: sure

## Score tracks ignore authored subject placement for pointer signals
- where: apps/playground/src/blits/course.ts:110 (weighing), apps/playground/src/blits/course.ts:181 (tracing)
- scenario: In pointer glow, author a place expression that shifts the subjects away from the stage center. Player updates the plotted coordinates before reading around(3), so those subjects lose their pointer weight. Both score passes leave the coordinates on the original grid, so they chart a glow that the stage does not show.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: offline playback omits position staging
- confidence: sure

## Mean offset stops score tracing when a solo leaves offset unwritten
- where: apps/playground/src/blits/course.ts:15 (NUMBERS), apps/playground/src/blits/course.ts:212 (tracing)
- scenario: Open the fold rules preset, set offset to mean, and show the score tracks. The turn-only solo probes successfully with no offset value because a mean vector has no rest. The channel reader indexes the missing offset outside the probe's catch and aborts the trace. The unwritten axes should produce gaps and the turn trace should still render.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the offset reader assumes a vector rest exists
- confidence: sure

## The delay grid ignores authored placement for pointer-based delays and targets
- where: apps/playground/src/blits/stamps.ts:65 (previewScopeOf)
- scenario: Give a dots composition a place expression that moves every subject several columns away and set a voice's stagger to s => 500 * around(2)(s). With the pointer centered, live playback reads zero delay for the displaced subjects. The Flow delay grid shades the original center subjects as delayed because its around signal reads the unplaced grid.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the preview plots build-time grid coordinates without evaluating place
- confidence: sure

## The signal diagram puts staggering before the target that guards it
- where: apps/playground/src/blits/flow.ts:103 (flowOf)
- scenario: Add a target selecting only the center column of the stagger wave preset. Flow draws voice → stagger → target, implying that the delay function sees the other columns before the target filters them. The engine checks target first and never asks stagger for a rejected subject, as the delay grid also shows.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/flowSignals.ts
- size: line
- cause: diagram step order reverses the target and stagger calls
- confidence: sure

## Files read

apps/playground/src/blits/both.ts
apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/flow.ts
apps/playground/src/blits/pointer.ts
apps/playground/src/blits/stagger.ts
apps/playground/src/blits/stamps.ts
apps/playground/src/blits/weight.ts
apps/playground/src/blits/writes.ts

<!-- done: 5 findings, files read: 9 -->
