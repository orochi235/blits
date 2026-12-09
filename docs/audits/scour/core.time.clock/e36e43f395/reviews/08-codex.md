## A child cued under a paused owner steps from before the cue
- where: src/engine/time/origin.ts:178 (origin)
- scenario: Let an owner run to 100 ms, pause it, and cue a stateful child at the owner's current reading at mix time 200. On its first probe at 200, a child with a 10 ms fixed step gets since=100 from the owner's previous moving clock and takes ten steps. Its elapsed time is zero and its first step should be measured from the cue. The separate startedAt clamp only corrects the fade's origin.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: subject-origin inversion loses the cue boundary on a plateau
- confidence: sure

## Pausing an owner erases a child's backward crossing between probes
- where: src/engine/time/origin.ts:214 (ownedRunBack)
- scenario: Cue a child with rate: 1, start: 0, a 100 ms stagger, freeze-before, and a stepping patch. The owner starts at 200 and runs backward at rate -1. Probe at mix time 50, pause the owner at 125, and probe again at 150. The child's subject crossed its start at mix time 100. ownedRunBack reads the paused clock even at mix time 50, sees 75 there, and skips the steps up to the crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: crossing search evaluates old times on current clocks
- confidence: sure

## A child frozen by a keep-state seek can miss its final step
- where: src/engine/time/origin.ts:87 (keptEnd)
- scenario: Put a 100 ms stateful patch with freeze-after under a rate-1 owner and start both at 0. Probe at 20, then at mix time 40 seek the child to 200 with state: 'keep' and probe again. The previous clock never reached 100, and the new clock extrapolates that boundary back to mix time -60. The owned freeze path uses that extrapolation and leaves the state at the 20 ms probe. The seek crossed the cutoff at 40, so the child should finish stepping there, as the same voice does without an owner.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: keep-state cutoff recovery excludes owned voices
- confidence: sure

## A keep-state seek back can lose the new origin after a rate change
- where: src/engine/time/origin.ts:33 (leave)
- scenario: Cue an unstaggered stateful voice at rate 1. At mix time 100 seek it to -50 with state: 'keep'. Its clock reaches 0 again at 150. At 200 set its rate to 2, then first probe the subject. The pre-seek clock reached 0, so leave drops the segment containing the new crossing. backFrom excludes the pre-seek clock when computing the subject's origin, leaving a 175 ms extrapolation from the new rate instead of the actual 150 ms crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: clock retention and rebuilt origin use different seek boundaries
- confidence: sure

## A reversing remapped owner dates a child's mark at the far end of a hold
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Remap an owner from 0 to 200 over 400 ms with a linear curve that holds at 100 between own times 100 and 300. Start it at own time 400 with rate -1. Cue a rate -1, no-duration child at owner reading 200, with seek: 100 and a mark at voice time 200. The child first reads 200 after 100 mix ms, as the owner enters the hold from above. The inverse picks own time 100 and reports the mark at 300 mix ms.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: remap inversion always selects the forward edge of a plateau
- confidence: sure

## A remap plateau on a reversing owner is treated as a backward crossing
- where: src/engine/time/owner.ts:233 (heading)
- scenario: Run an owner backward through a remap that holds its children's clock at 100 between own times 100 and 300. While in the middle of the hold, cue a child at start: 100. The child's start matches a stationary owner clock, but startsOn sees the negative unremapped rate, leaves the child pending, and keeps it pending as the clock subsequently runs below 100. A child cued at that reading on a paused owner starts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: direction calculation omits the owner's remap
- confidence: sure

## Files read
src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts
<!-- done: 6 findings, files read: 3 -->
