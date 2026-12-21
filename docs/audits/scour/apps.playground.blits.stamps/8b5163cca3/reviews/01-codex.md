## Score playback previews ignore authored subject placement
- where: apps/playground/src/blits/course.ts:114 (weighing), apps/playground/src/blits/course.ts:190 (tracing)
- scenario: Author a place expression that moves a subject across an around(3) weight's boundary and open the score tracks. Player.prepare stages those positions before each sync. Both score replay loops sync and read the grid positions initially plotted by compile, so the weight and solo tracks omit the change shown on stage.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: replay skips frame staging
- confidence: sure

## Flow stamps show unbounded folds for channels with authored bounds
- where: apps/playground/src/blits/flow.ts:132 (flowOf)
- scenario: Set the glow sum rule's upper bound to 1 and add a glow-writing voice. The glow stamp draws an unbounded sum even where the configured fold saturates. flowOf passes only the rule name, and the stamp recreates a channel with no bounds. The same stamp appears in the filtered fold.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FlowDiagram/types.ts, apps/playground/src/widgets/FlowDiagram/style.ts, apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/curves.ts, apps/playground/src/app/flowKey.ts
- size: design
- cause: diagram drops configured bounds
- confidence: sure

## An unwritten mean offset aborts all score traces
- where: apps/playground/src/blits/course.ts:15 (tracing)
- scenario: Set offset to mean and open the score for a voice that writes only scale. The mean vector has no rest, so this solo's pose has no offset. Reading offset[0] throws in the sampling callback, outside the probe's catch, and interrupts the entire trace. The unwritten offset should leave a gap while scale still traces.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: line
- cause: unchecked indexing of an absent channel
- confidence: sure

## Score tracks omit recorded level changes
- where: apps/playground/src/blits/course.ts:114 (weighing), apps/playground/src/blits/course.ts:190 (tracing)
- scenario: Record a level moving from 0 to 1 on the playground and use that level as a voice's weight. Playback applies the recorded values before each sync. Score replay uses the level's authored starting value throughout, so the weight track can stay flat at zero while the voice fades in on stage. Solo patch expressions that read the level likewise miss the recording.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/course.ts
- size: function
- cause: replay skips recorded input staging
- confidence: sure

## Stagger grids read grid positions for compositions with authored placement
- where: apps/playground/src/blits/stamps.ts:65 (previewScopeOf)
- scenario: Use a three-column stage with place set to s => [s.col + 1, s.row] and stagger set to s => 100 * around(1)(s). With the pointer centered at column 1, the grid gives the middle subject the 100 ms delay, although column 0's subject now occupies that position. The preview should evaluate the opening placement on the subjects it plots.
- evidence: read
- severity: medium
- fix: apps/playground/src/blits/stamps.ts
- size: function
- cause: preview plots unplaced subjects
- confidence: likely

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
