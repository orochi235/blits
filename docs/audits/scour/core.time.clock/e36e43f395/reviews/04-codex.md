## A backdated fade can forget an earlier fade-in stall
- where: src/engine/time/clock.ts:121 (stalled)
- scenario: Start a looping voice at 0 with a 100 ms linear fade-in. Fade it at 20 ms and rise at 40 ms, then fade it again at 200 ms and rise at 220 ms. The second rise prunes the 20–40 ms stall. Now call the supported fade({ at: 60, over: 1000 }). The fade freezes the start gain at 0.6 instead of 0.4, because only 40 ms of fade-in had elapsed at 60 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts
- size: design
- cause: stall retention assumes future fade timestamps are monotonic
- confidence: sure

## A child cued on a paused owner catches up state from before its cue
- where: src/engine/time/origin.ts:178 (origin)
- scenario: Sync at 0, create an owner at rate 0, sync at 100, and cue a child with a stateful patch that adds dt in step. Let the child default to the owner's current position and probe immediately. The subject's origin resolves to the owner's anchor at 0, so the child steps through 100 ms before its first result. The child starts at its cue at 100, as startedAt already recognizes for its fade, so the first probe should have no pre-cue time to catch up.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject origin skips the parked-owner cue check
- confidence: sure

## Pausing an owner can erase its child's last backward crossing
- where: src/engine/time/origin.ts:214 (ownedRunBack)
- scenario: Cue a looping stateful child at owner time 100 with freeze: 'both'. Probe it at mix time 200, reverse its owner at rate −1, sync to 325 without probing, and pause the owner before probing again. The child crossed its start at 300 and should step from 200 to 300 before freezing. The crossing search reads the owner's new rate-0 clock at both ends of the interval, sees 75 at both ends, and skips the final 100 ms of stepping.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: backward crossing search extrapolates current owner controls over past frames
- confidence: sure

## An endless patch receives a NaN phase when cued backward
- where: src/engine/time/clock.ts:386 (phaseBefore)
- scenario: Use an Infinity-duration function patch, a duration used in test/engine/voice/handle.test.ts, and cue it at rate −1 as documented for endless patches. At elapsed −16 ms, phaseBefore evaluates (−16 + Infinity) / Infinity and passes NaN to the patch. A function patch returning the phase in its delta emits NaN instead of the phase 0 used for the same duration at nonnegative elapsed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: missing infinite-duration guard on the negative-time path
- confidence: sure

## A child fades late when its owner reverses into a remap plateau
- where: src/engine/time/owner.ts:77 (mixTime)
- scenario: Give an owner a remap with window [0, 100], length 200, and curve { linear: [0, [0.5, 0.25, 0.75], 1] }. Cue a looping child at local 50 with a 100 ms fade-out. Advance to mix time 200 and set the owner's rate to −1. The child's clock reaches its start again at 250, when the owner enters the plateau from the right. mixTime inverts local 50 to the left edge, mix time 350, so the natural fade can remain at full weight after 250 instead of fading from the crossing.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: reverse time conversion uses the forward edge of a remap plateau
- confidence: sure

## A pending child cannot start on a stationary remap plateau during reverse playback
- where: src/engine/time/owner.ts:233 (heading)
- scenario: Play an owner with window [0, 100], length 200, and curve { linear: [0, [0.5, 0.25, 0.75], 1] } up to mix time 200, then reverse it at rate −1. At mix time 275 the owner's remapped clock is holding at 50. Cue a child at the default start of 50. startsOn treats the clock as moving backward and keeps the child pending, even though the child can start and show its first frame throughout the hold. When the plateau ends the clock falls below 50 and the child's chance to start has passed.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/remap.ts
- size: function
- cause: heading ignores the remap's stationary intervals
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts

<!-- done: 6 findings, files read: 3 -->
