## Resuming inside a recorded frame rewrites earlier physics steps
- where: packages/rapier/src/frames.ts:218 (FrameLog.record)
- scenario: With 10 ms fixed steps, advance from mix time 0 to 60 in one sync under force A. Seek to 30, change the live control input to force B, and sync to 40 without a taped write. The 60 ms record stays ahead, so the insertion range is empty and no prefix is saved at 30. Replaying from a world snapshot before 30 then uses the 40 ms record's force B for steps through 30 that originally took force A.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: prefix preservation requires a nonempty replacement range
- confidence: sure

## Preparing paused history makes its holds immune to host-time eviction
- where: packages/rapier/src/frames.ts:84 (FrameLog.restore)
- scenario: Pause a stored physics mix with rate 0, keep syncing until hold records page out, and prepare the paused time to scrub those frames. Restored holds get host time negative infinity, which forgetPaused explicitly skips. Repeated prepare calls during the same pause accumulate historic hold records in memory even as new records continue paging out under the configured window.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restored holds lose the host time needed for eviction
- confidence: sure

## A tape without stable entry IDs can replay the wrong branch's physics inputs
- where: packages/rapier/src/tape.ts:66 (madeSince)
- scenario: Use the equal-timestamp branches exercised by packages/rapier/test/frames.test.ts with a Tape exposing neither idAt nor observe. Park different force records on the two branches, pick the alternate, and let the next sync consume its only call. By the time madeSince runs, now.branch is undefined and played equals was.next. It reports ordinary replay on the old branch, so physics never unstashes the selected branch's force records.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts, src/types/history.ts
- size: design
- cause: branch identity is inferred from timestamps after the selected call is consumed
- confidence: sure

## Files read

packages/rapier/src/channels.ts
packages/rapier/src/frames.ts
packages/rapier/src/holds.ts
packages/rapier/src/index.ts
packages/rapier/src/store.ts
packages/rapier/src/tape.ts

<!-- done: 3 findings, files read: 6 -->
