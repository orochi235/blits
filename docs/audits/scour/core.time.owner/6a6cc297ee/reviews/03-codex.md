## Seeking an owned child moves the rollback boundary of its preceding rate write
- where: src/engine/time/span-clock.ts:19 (unfit)
- scenario: On a steadily advancing owner, change a live child's rate from 1 to 2 at owner time 100, then seek the child at owner time 150. Rewind the owner to 125 and let the next frame visit the child while it is still in play. The seek reanchors the current clock at 150 without adding an earlier entry, so unfit treats 150 as the boundary and restores rate 1 at 125. The rate-2 segment from 100 to 150 should still be in effect there.
- evidence: read
- severity: medium
- fix: src/engine/voice/handle.ts
- size: design
- cause: uses the current clock anchor as the rollback boundary
- confidence: sure

## A state-preserving seek loses an end crossed before a ramp reversed
- where: src/engine/time/origin.ts:92 (keptEnd)
- scenario: A freeze-after stateful voice ramps from +2 to -2 over 100 ms starting at elapsed 0. It crosses its end at elapsed 40 going forward. Sync to mix time 90, when the voice reads 18, without probing in between, then seek past 40 with state kept. The end lookup sees the saved backward leg finishing below 40 and returns the seek time, 90. The forward leg reached 40 at about mix time 27.64, so the next frozen probe steps too far.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: checks the clock's final reading before looking for a crossing
- confidence: likely

## Fixed-step state starts before a child cued on a paused owner
- where: src/engine/time/origin.ts:178 (origin)
- scenario: Run an owner to local 100 at mix time 100, pause it, and at mix time 200 cue an unstaggered child at the default start with stepMs 10. The child's clock starts at owner time 100. Its origin resolves through the clock that hit 100 at mix time 100, so its first probe at mix time 200 can take ten steps before the child was cued. The same file's startedAt already puts the child's fade origin at 200.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: record origin omits the cue-time correction for a held owner reading
- confidence: sure

## Reverse traversal of an owner remap dates a child boundary at the wrong end of a plateau
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Remap owner elapsed 0..400 to child time 0..200 with child time held at 100 from owner elapsed 100 to 300. Cue the owner at elapsed 400 and rate -1, with a child starting at child time 100. The child runs backward and first reaches its start at mix time 100, when owner elapsed reaches 300. The inverse instead uses owner elapsed 100, returning mix time 300 for that boundary and misdating the child's exit.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: design
- cause: uses the forward remap inverse for both traversal directions
- confidence: sure

## Pausing an owner after a backward crossing hides the crossing from its frozen child
- where: src/engine/time/origin.ts:214 (ownedRunBack)
- scenario: Probe a freeze-before stateful child (start 100) at mix time 250, with its owner then reading 150 and running at -1. Sync to 325, pause the owner before probing, then probe the child. The owner crossed local 100 at mix time 300. The search reads the new paused clock at both 250 and 325, gets 75 at both, and returns NaN. The child's final step to mix time 300 is skipped.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: searches the current clock instead of the clocks that ran during the interval
- confidence: sure

## Frequent owner rate writes can move an already established fade origin
- where: src/engine/time/origin.ts:47 (leave)
- scenario: Start a nested owner at local 100 on an outer owner initially running at rate 1. While the inner owner's long fade-in is active, make more than 256 rate changes on the outer owner after mix time 200, alternating rates 2 and 3. When compaction drops the outer owner's clock that actually read 100 at mix time 100, startedAt can take a surviving clock's extrapolated crossing instead. A fade already in progress changes weight because its start time moved.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: compaction drops the crossing while fade evaluation still recomputes it
- confidence: sure

## Files read

src/engine/time/origin.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts
<!-- done: 6 findings, files read: 3 -->
