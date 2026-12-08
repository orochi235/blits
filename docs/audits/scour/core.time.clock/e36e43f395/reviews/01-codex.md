## Inverting a shallow ramp ignores its acceleration
- where: src/engine/time/clock.ts:290 (timeWith)
- scenario: Start a clock from rest and ramp to rate 0.000001 over 1000000 ms. Its elapsed time reaches 0.125 ms halfway through, but timeWith returns Infinity for that target because its linear fallback divides by zero. A delayed cue can lose its predicted start even though the ramp crosses it.
- evidence: read
- severity: low
- fix: src/engine/time/clock.ts
- size: function
- cause: absolute acceleration cutoff
- confidence: sure

## A ramp turning forward reports lower elapsed targets at its anchor
- where: src/engine/time/clock.ts:282 (timeWith)
- scenario: A clock anchored at elapsed 100 ramps from -1 to +1 over 100 ms. It first reads elapsed 80 about 27.64 ms after the anchor, but timeWith returns the anchor, when it reads 100. That gives a caller inverting an owner's clock the wrong time for a child scheduled within the initial backward leg.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: forward-only assumption for targets below the anchor
- confidence: sure

## Rebasing before a ramp's anchor starts the ramp early
- where: src/engine/time/clock.ts:354 (rebaseWith)
- scenario: Ramp a pending child from rate 1 to 3 over 100 ms, anchored at its scheduled local start of 100. After it has started, run its owner back to local 50 and seek the child while it is still live, with history keeping it under the owner. With no earlier rate write to restore, the seek rebases the ramp to start at 50 and last 150 ms. From local 50 to 100 the child clock runs for about 66.67 ms of elapsed time instead of 50 ms.
- evidence: read
- severity: low
- fix: src/engine/time/clock.ts
- size: design
- cause: ramp start tied to the new anchor
- confidence: sure

## Frozen state can step past a voice's end after a pause and keep-state seek
- where: src/engine/time/origin.ts:78 (keptEnd)
- scenario: Cue a stateful 50 ms voice at mix time 0 with freeze after. Pause its rate at 75 ms, then seek its elapsed to 200 at mix time 100 with state kept. The past paused clock never read elapsed 50, but timeWith reports its anchor at 75 for that target, and keptEnd uses this as the cutoff. A frozen record can therefore take another 25 ms of steps instead of staying at its state at mix time 50.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: paused anchor mistaken for a historical crossing
- confidence: sure

## An owner cued backward dates later child origins to its own start
- where: src/engine/time/origin.ts:139 (originOf)
- scenario: At mix time 0, cue an owner at rate -1 with seek 300 and a pending child at owner time 350 with a 100 ms fade in. At mix time 50, change the owner to rate 1. The child starts at mix time 150. Since the durationless owner stays beginless, originOf returns mix time 0 for the child's origin and its fade is already complete when the child starts.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: beginless subject shortcut applied to child clock targets
- confidence: sure

## A reversed owner maps an unreachable child time to negative infinity
- where: src/engine/time/owner.ts:65 (mixTime)
- scenario: Pause a finite child before its endpoint while its owner is running backward. If it has yet to reach the queried endpoint in its direction of travel, the child's clock returns Infinity to indicate it cannot reach it. Passing that through backWith on the owner returns negative infinity, violating the unreachable result of the clock conversion.
- evidence: read
- severity: low
- fix: src/engine/time/owner.ts
- size: line
- cause: unreachable sentinel passed into reverse inversion
- confidence: sure

## A long-lived owner keeps every increasing child completion time
- where: src/engine/time/owner.ts:45 (Holding.left)
- scenario: Keep one endless child active under a plain owner and cue successive finite children which finish and leave. Each one has a later coast time, so the owner's coasts array gains two entries per completed child even with history disabled. The owner never retires and there is no pruning during forward playback, so memory grows with the number of completed cues.
- evidence: read
- severity: medium
- fix: src/engine/voice/fade.ts, src/engine/history/seek/seek.ts
- size: design
- cause: coast history grows without a retention limit
- confidence: sure

## Rising from a backdated fade can jump the fade-in weight
- where: src/engine/time/clock.ts:101 (stalled)
- scenario: Start a linear 1000 ms fade-in at 0. Fade out at 100 and rise at 200, recording a stall from 100 to 200. At 300 start a long fade out backdated to 50, then rise immediately. The second fade froze the fade-in at 50, but merging its stall uses the old start of 100. The fade-in factor jumps from 0.05 to 0.10 on the rise independently of its recovery ramp.
- evidence: read
- severity: medium
- fix: src/engine/time/clock.ts
- size: function
- cause: overlap merge assumes new intervals start later
- confidence: sure

## A backward loop can sample the end at an exact negative pass boundary
- where: src/engine/time/clock.ts:336 (phaseBefore)
- scenario: For a 0.1 ms pass and elapsed equal to -3 times its duration, the remainder is a tiny negative value. phaseBefore wraps it to nearly the full duration and returns a phase just below 1. The time is the start of a pass by the same product-based boundary rule used on the positive side, so an asymmetric loop samples the wrong end there.
- evidence: read
- severity: low
- fix: src/engine/time/clock.ts
- size: function
- cause: remainder rounds away from the pass boundary
- confidence: sure

## Reverse crossing history drops the backward leg of a ramp that turns forward
- where: src/engine/time/origin.ts:55 (pastRunBack)
- scenario: A voice starts at elapsed 100 and rate -1, and ramps to +1 over 100 ms. A subject staggered by 80 ms freezes before its start after the clock crosses 80 at mix time about 27.64. After the turn at 50, the saved ramp still has endpoints of opposite signs, so pastRunBack skips it and the frozen subject loses the time it should step up to.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts, src/engine/mix/move.ts
- size: function
- cause: full ramp direction used for a truncated historical segment
- confidence: sure

## Dropping an intermediate clock loses the freeze cutoff after a keep-state seek
- where: src/engine/time/origin.ts:30 (leave)
- scenario: Cue a non-staggered stateful voice at time 0 with duration 50, freeze after and rate 1. At 10 set rate 2, at 40 set rate 3, and at 60 seek to 200 keeping state. Its end was crossed at 30, on the clock omitted at 40 because the origin at 0 had already been recorded. keptEnd cannot bridge the gap from 40 back to 10, so the frozen record uses an extrapolation of the post-seek clock instead of the actual cutoff.
- evidence: read
- severity: medium
- fix: src/engine/time/origin.ts
- size: function
- cause: history retention accounts for start origins only
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/origin.ts
src/engine/time/owner.ts

<!-- done: 11 findings, files read: 3 -->
