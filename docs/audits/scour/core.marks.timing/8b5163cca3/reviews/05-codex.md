## A descending remap closes a nested owner at the beginning of a plateau at its start
- where: src/engine/marks/course.ts:242 (pastStart)
- scenario: Give an outer owner the 100 ms plateau from its own 100 to 300 ms used in the timing tests, cue an inner owner at 100, and cue a 1000 ms child under the inner owner. After the inner owner starts, reverse the outer owner at its own 400 ms. On the way back, timing cuts the grandchild when the outer owner's clock reaches 300 ms and its remap first reads 100. The engine's ownerReading keeps the inner owner open at equality throughout the plateau, until the outer clock goes below 100 ms.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: the inclusive lower bound uses first arrival as the descending exit
- confidence: sure

## A remap plateau hides the boundary where a child returns to its older clock
- where: src/engine/marks/course.ts:178 (courseOf)
- scenario: Give an owner a remap that reads 100 throughout its own times 100 to 300. Change a long-lived child's rate from 1 to 2 in the middle of that plateau, let the owner reach its own 400 ms, then reverse it at rate -1. The new stint applies at local readings greater than or equal to 100. Timing cuts the descending stage at the first reading of 100, then samples one millisecond into the remaining unbounded interval, still on the plateau. It uses the rate-2 stint for the whole remainder, so after the owner actually moves below 100, timing can still report a doubled child rate while playback has returned to the rate-1 stint.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: stint applicability changes at departure from the equal reading on descent
- confidence: sure

## A fade scheduled after frozen passes extends the reported pass visibility
- where: src/engine/marks/timing.ts:149 (work)
- scenario: Cue a 400 ms patch with freeze 'after' and anchor out 500 with a 100 ms fade. The forward exit is Infinity because the freeze keeps the voice, so fadesOn becomes true and extends shows.to from 400 to 600. The documented shows boundary is 400 because the fade starts after the last pass. The end mark can still give 600.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: the fade is compared with the lifetime exit instead of the pass boundary
- confidence: sure

## A pending child can start on a descending remap plateau that timing says it will never show on
- where: src/engine/marks/course.ts:333 (firstStart)
- scenario: Cue an owner at rate -1 with seek 200 and a remap that reads 100 throughout its own times 100 to 300. Give it a pending 400 ms child at start 100 with seek 200. On the first frame the owner's remapped heading is zero, so startsOn accepts equality and the child's middle frame plays. Timing treats the plateau as descending, rejects equality, and finds no later opening because the owner only moves below 100.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: start eligibility uses the direction of the owner's unremapped stage
- confidence: sure

## Timing uses a stale end anchor for a voice on the mix clock after its target is retimed
- where: src/engine/marks/timing.ts:442 (outOf)
- scenario: Cue a named 1000 ms target at 0 and give it an internal mark at 600. Cue a second root voice with a long pass and an end anchor at that mark. After syncing through 100, set the target's rate to 2 and query the follower's timing before the next sync. The mark moves to 350, and placement will use 350 at the next sync, but timing keeps the old cut at 600. The owned equivalent calls outTarget against the changed clock.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: root voices skip live out-anchor resolution
- confidence: sure

## Timing uses a stale start anchor after its target is retimed
- where: src/engine/marks/timing.ts:80 (work)
- scenario: Cue a named 1000 ms root voice with an internal mark at 600 and a pending follower with its start anchored to that mark. Sync through 100, then set the target's rate to 2. A timing query before the next sync dates the follower and its pass from 600. The target mark now resolves to 350, which the next sync uses to place and anchor the follower's clock.
- evidence: read
- severity: medium
- fix: src/engine/time/place.ts, src/engine/time/resolve.ts
- size: design
- cause: pending start placement is read from the last sync
- confidence: sure

## A loop override erases an explicit fade on a frozen voice whose passes already ended
- where: src/engine/marks/timing.ts:491 (cutAt)
- scenario: Cue a 400 ms patch with freeze 'after', sync at 0 and 500, and call fade({ over: 100 }) at 500. The voice has settled played true and its explicit fade ends at 600. Asking timing with loop: 3 makes cutAt ignore the active fade and report shows through 1200. The added passes would play through the existing fade only until 600.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: successful completion is treated as the reason for any subsequent fade or departure
- confidence: sure

## A weight write changes the loop estimate of a backward voice without changing its clock
- where: src/engine/marks/timing.ts:313 (clockFor)
- scenario: Cue a 400 ms patch at rate -1, sync at 0 and 100, and ask timing with loop: 2. The implicit starting elapsed moves from 400 to 800. Set the handle's weight to 0.5 and ask again at the same mix time. The weight setter sets written and the already-started voice now keeps its old anchor at 400, making the predicted span end at 400 instead of 800. Both nonzero weights leave its clock and loop override unchanged.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: any handle write is used as evidence of a clock write
- confidence: sure

## A completed voice reports its host pace using later mix rate changes
- where: src/engine/marks/course.ts:350 (paceAt)
- scenario: Play a 400 ms voice at mix rate 1, sync until it leaves, then set the mix rate to 2. Timing selects the voice stage at its departure but multiplies it by the mix rate now, reporting rate 2 and pass 200 for a play that took place entirely at rate 1 with a 400 ms pass. Retiming the voice's owner after departure already has test coverage and is dated at departure.
- evidence: read
- severity: medium
- fix: none outside the cited file
- size: function
- cause: historical voice pace is multiplied by the live transport rate
- confidence: sure

## Files read

src/engine/marks/course.ts
src/engine/marks/timing.ts

<!-- done: 9 findings, files read: 2 -->
