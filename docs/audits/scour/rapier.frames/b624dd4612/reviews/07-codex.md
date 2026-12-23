## Resuming between recorded frames changes the inputs for steps that already ran
- where: packages/rapier/src/frames.ts:218 (FrameLog.record)
- scenario: With history and a 10 ms fixed step, sync at mix times 0 and 100 with a steady force, then seek to 50. Change the external force read by a drive patch and resume at mix time 60 without making a taped call. The live world already took the steps through 50 using the original force, but recording 60 inserts it before 100 without saving the original inputs through 50. A later replay from the earlier world snapshot uses the 60 frame's new force for steps through 50 and gives a different position at 50.
- evidence: read
- severity: high
- fix:
- size: function
- cause: prefix preservation requires removing a frame even when an insertion supersedes some of its steps
- confidence: sure

## The kinematic channel table describes switching channels instead of weighted channels
- where: packages/rapier/src/channels.ts:53 (kinematic2, kinematic3)
- scenario: A reader recreates the kinematic kit from the README table using `last()` and crossfades two voices that write different goals. The custom kit switches values instead of following the weighted intermediate goals of the exported kit, which the prose below the table describes.
- evidence: read
- severity: low
- fix: packages/rapier/README.md
- size: line
- cause: stale channel table
- confidence: sure

## A tape without stable entry IDs can replay the wrong branch’s physics inputs
- where: packages/rapier/src/tape.ts:66 (madeSince)
- scenario: Use a tape adapter that exposes the declared Tape methods without an observer or stable entry IDs. The equal-timestamp branches exercised in the Rapier frame tests have different recorded pushes. Pick the alternate branch and sync far enough to replay its sole call before physics polls the tape. The new stand has no next branch, and the applied timestamp equals the old current branch's next timestamp. The code reports a replay of the old branch without selecting the alternate frame log, so the step can use the old branch's push.
- evidence: read
- severity: medium
- fix: src/types/history.ts, packages/rapier/src/physics.ts
- size: design
- cause: equal call timestamps cannot identify which branch was replayed after a branch pick
- confidence: sure

## Paged hold records return without the host time needed to evict them during a pause
- where: packages/rapier/src/frames.ts:84 (FrameLog.restore)
- scenario: Keep a physics mix paused with history paging while syncing many host frames, then advance the mix until that pause leaves memory. Prepare and seek back to a frame in the pause and continue syncing at rate zero. The store can return every hold record at that mix time, and restore gives all of them the default host time of negative infinity. The paused eviction loop skips those records forever while the mix stays at that time, so the frame log retains the entire loaded pause even after the host history window has elapsed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: hold paging discards the paused eviction clock
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/frames.ts
packages/rapier/src/holds.ts
packages/rapier/src/index.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts

<!-- done: 4 findings, files read: 6 -->
