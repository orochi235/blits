## Deleting a nested span can leave a blend in an incompatible parent span
- where: apps/playground/src/blits/groupEdits.ts:98 (deleteGroup)
- scenario: Put two short voices in a blend inside a together span, and nest that span in a sequential span. Delete the inner span. The edit promotes both blend members into the sequential span and accepts the composition. A span holding a blend must play its children together, and moving the same blend directly with joinGroup is refused.
- evidence: read
- severity: medium
- size: function
- cause: promotion bypasses blend validation
- confidence: sure

## A child’s fade-in mark can revive a stale group weight on subjects it never targets
- where: apps/playground/src/blits/course.ts:149 (weighing)
- scenario: Disable lanes and give an owner weight 1 on column 0 and 0.25 on column 1. Let a short child targeting only column 0 end before a second child targeting only column 1 starts fading in at a sampled time such as 500 ms. The start mark passes the child check for both columns, so the old column-0 owner record makes the group track jump to 1. Only column 1 should count, giving 0.25.
- evidence: read
- severity: medium
- size: design
- cause: voice-wide start marks used as subject participation
- confidence: sure

## Angle tracks jump a full turn when a weighted spin crosses the wrap point
- where: apps/playground/src/blits/course.ts:238 (advanceTurn)
- scenario: Use the Angle rule for turn and give a looping voice weight 2 and a 500 ms function patch that returns turn as 360 times phase. The solo folds the short-way angle at double weight. Near a half turn its frame values can jump from 336 to -360, a change of -696 degrees. The track adds just one turn and plots a -336-degree step where the visible rotation advanced 24 degrees.
- evidence: read
- severity: medium
- size: line
- cause: single-turn correction for a multi-turn difference
- confidence: sure

## Files read

apps/playground/src/blits/color.ts
apps/playground/src/blits/course.ts
apps/playground/src/blits/edit.ts
apps/playground/src/blits/groupEdits.ts
apps/playground/src/blits/moves.ts
apps/playground/src/blits/staging.ts
apps/playground/src/blits/weight.ts

<!-- done: 3 findings, files read: 7 -->
