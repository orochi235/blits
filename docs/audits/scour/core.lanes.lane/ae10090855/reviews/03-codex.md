## A weight query during a fill can return a value older than the subject's last probe
- where: src/engine/lanes/lane.ts:95 (keepProbed)
- scenario: Probe a subject from the lanes in successive fills while a later voice's weight rises from 0.25 to 0.5. In the next fill, an earlier voice's weight callback calls the later voice's handle.weightOf(subject). The global fill number has already advanced, so reported reads Row.PROBED. The later row has yet to run keepProbed, so it returns 0.25 instead of the 0.5 from the last probe. A query after that row runs returns 0.5 even though the subject has not been probed again.
- evidence: read
- severity: medium
- fix: src/engine/lanes/lanevoices.ts, src/engine/lanes/crowd/rows.ts
- size: design
- cause: the reader switches to the saved weight before the row saves it
- confidence: sure

## Dropping the current subject during a fill skips the subject moved into its position
- where: src/engine/lanes/lane.ts:430 (Lane.remove)
- scenario: A multi-subject laned voice's weight callback calls mix.drop on the subject being processed, for example when a host removes an expired item during its update. With subjects A and B at positions 0 and 1, dropping A moves B into position 0 and shortens the list. The running fill still has A's position and subject number in locals. It finishes that iteration and advances to position 1, so it never folds B on this pass and can write A's weight into B's row.
- evidence: read
- severity: medium
- fix: src/engine/lanes/subjects/lanesubjects.ts, src/engine/lanes/keys/fill.ts
- size: design
- cause: swap removal mutates the row list during traversal
- confidence: sure

## The latest fade start can make a lane force other subjects to full weight mid-fade
- where: src/engine/lanes/lane.ts:422 (Lane.noteSince)
- scenario: Play a laned keys voice with a 100 ms fade-in, delays of 0 ms and 25 ms for two subjects, and a piecewise-linear fade easing through (0, 0), (0.5, 1), (0.75, 0.5), and (1, 1). At 75 ms the later subject's easing gives 1 at progress 0.5. The lane's start-time summary makes reset declare the lane flat, so the earlier subject also gets weight 1 even though its easing gives 0.5 at progress 0.75.
- evidence: read
- severity: medium
- fix: src/engine/lanes/keys/fill.ts
- size: function
- cause: latest start plus eased weight 1 is treated as proof that every fade has completed
- confidence: sure

## Files read

src/engine/lanes/lane.ts

<!-- done: 3 findings, files read: 1 -->
