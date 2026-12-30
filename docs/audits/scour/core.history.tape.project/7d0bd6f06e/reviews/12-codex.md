## Discarded projections leave an unbounded list of weak references
- where: src/engine/history/tape/outstanding.ts:26 (outstand)
- scenario: A paused inspector repeatedly projects the same mix and discards each projection while the transport receives no sync or cue. The answers can be garbage collected, but every WeakRef remains in the list, and the next subject drop scans the full list. Storage and drop work should track outstanding projections rather than every projection ever made during the pause.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: append-only weak-reference list
- confidence: sure

## A later grid setting changes the pose of an earlier numbered frame at the same mix time
- where: src/engine/history/tape/project.ts:155 (projectAll)
- scenario: With history and a 10 ms grid, sync to mix time 25, probe a clock-driven patch, and save the frame number. Change the grid to 5 ms at time 25. Reading the saved frame uses the new grid's origin of 25 and samples the patch at 25, even though that frame showed the sample at 20. The copied grid lines are selected by mix time alone, so the same problem occurs if the change is recorded during a later frame while paused at 25.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: function
- cause: grid selection ignores the historical frame cut
- confidence: sure

## A patch that makes a nested projection can keep a subject drop from returning
- where: src/engine/history/tape/outstanding.ts:42 (settleOutstanding)
- scenario: A patch for subject A reads subject B through a fresh `m.project(m.now)`; the B branch returns a value directly. With A still unprobed, retain a projection and call `m.drop(A)`. Settling it runs A's patch, which registers a new projection in the same outstanding list. The array iterator visits that projection too, whose A read appends another. Drop should settle projections already outstanding when it began.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/project.ts
- size: function
- cause: settlement iterates a list that nested projections append to
- confidence: sure

## A paged projection uses a surviving grid setting for frames recorded under a discarded one
- where: src/engine/history/tape/project.ts:155 (projectAll)
- scenario: Record a clock-driven mix at time 25 under a 10 ms grid, change to a 5 ms grid later, then play until the frame and old grid are outside the resident history window. With a history store, prepare the old frame and project it. The frame comes back but the discarded 10 ms grid does not. The projection samples at 25 instead of the original 20 when the surviving grid line has no mark in force that far back.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/time/transport/transport.ts, src/engine/history/unpage.ts, src/types/history.ts
- size: design
- cause: grid settings are shed without paging
- confidence: sure

## Files read

src/engine/history/tape/doubt.ts
src/engine/history/tape/outstanding.ts
src/engine/history/tape/project.ts
src/engine/history/tape/standing.ts

<!-- done: 4 findings, files read: 4 -->
