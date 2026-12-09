## A child cued on a paused owner steps through time before its cue
- where: src/engine/time/origin.ts:152 (originOf)
- scenario: Use the paused-owner setup in test/owner-backward.test.ts with a stateful patch that accumulates dt. Pause the owner at mix time 33, cue its unstaggered child at 83 with the default start, and first probe it at 84. The child's start is owner time 33. The walk finds that reading at mix time 33 and makes the first step cover 51 ms. The child started at its cue, so its first step should cover 1 ms. startedAt already applies the cue correction for the fade, while the subject's since and step use the uncorrected origin.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: cue-time correction missing from subject origin
- confidence: sure

## A frozen child misses its backward crossing when its owner pauses before the next probe
- where: src/engine/time/origin.ts:214 (ownedRunBack)
- scenario: Use the stateful child in test/freeze.test.ts that starts at owner time 100 and freezes before its start. Probe at mix time 200, turn the owner from rate 1 to -1, sync at 350 without probing, pause the owner, then probe at 375. The child crossed its entrance at 300 and should step 100 ms more. ownedRunBack evaluates the previous probe time on the owner's new stationary clock, which reads 50 even at 200. It rejects the interval and leaves the child's frozen state at the previous probe's value.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: backward crossing search evaluates the interval on current clocks
- confidence: sure

## Trimming old clocks changes the first step of a late subject
- where: src/engine/time/origin.ts:47 (leave)
- scenario: Cue an endless stateful voice with stagger returning 0, and alternate its rate between 1 and 2 every 10 ms from time 10. First probe a subject at time 2570, after the 257th write. The oldest surviving clock starts at time 1280 reading 1920 at rate 1. origin extrapolates that clock back to -640 for the subject's zero delay, so the first step covers 3210 ms instead of the 2570 ms since the real origin at 0. The documented first dt depends on the real origin even when the first probe is late.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: evicted crossings replaced by backward extrapolation
- confidence: sure

## A backward owner dates a child's exit at the far side of a remap plateau
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Use the plateau from test/values/motion/easing/remap.test.ts, where owner elapsed 100 through 300 all read as child time 100. Cue that owner at mix time 0 with seek: 400 and rate: -1, and cue a finite child at child time 100. The child's clock reaches its backward exit at mix time 100, as the owner enters the plateau at elapsed 300. mixTime picks owner elapsed 100 and predicts the exit at mix time 300. On a sync at 150, the move path also computes the child's start from that same inverse, which bounds the fade timestamp to 300. The fade should be dated at 100.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: reverse traversal uses the forward plateau inverse
- confidence: sure

## A keep-state seek steps a voice that was already frozen at its cue
- where: src/engine/time/origin.ts:95 (keptEnd)
- scenario: Cue the 100 ms stateful patch from test/freeze.test.ts with freeze: 'after', seek: 100 and rate: 0 at mix time 0 and probe it. At mix time 50 call seek(200, { state: 'keep' }) and probe again. The old clock read exactly 100 from cue onward, but keptEnd rejects that boundary because the old clock was stopped. The fallback in endFor places the old end at the new anchor, so the still-frozen state steps through 50 ms it should have held.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exact frozen boundary requires a positive rate
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts

<!-- done: 5 findings, files read: 3 -->
