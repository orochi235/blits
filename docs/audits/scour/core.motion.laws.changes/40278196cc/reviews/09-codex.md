## The spring solver skips the first landing when the settle window falls between samples
- where: src/values/motion/laws/solve.ts:191 (landing)
- scenario: Solve one axis with `from: [0.9994]`, `to: [0]`, `velocity: [1.0015]`, `stiffness: 1`, `damping: 2`, and `settle: 1`. At 0.51 ms both the displacement and the speed are below 1, so the solver should have landed by then and should stay landed. The initial energy bound is below 1 ms, so the search jumps directly to 1 ms, where the displacement is above 1. It misses the first landing and reports a later one.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/landing-bound.ts
- size: design
- cause: minimum sampling step can jump over a nonmonotonic settle window
- confidence: sure

## A sleeping edit can run before an edit already booked for its wake time
- where: src/values/motion/laws/chain.ts:52 (wakeOrder)
- scenario: Before cueing a tween, book `p.set(b, 10, 0)`. Cue it on a paused mix at voice time 0, probe another subject, and let the mix sleep without probing b. Call `p.set(b, 20)` in the sleep and wake the mix at the same voice time. The wake gives the second set a finite wake sequence, but the pre-cue set has a NaN sequence. The subtraction falls through to the wake-first tie break, so the live queue applies 20 and then 10. The earlier booking should apply first and leave 20, as the retimed projection's ordering does.
- evidence: read
- severity: medium
- fix: 
- size: line
- cause: unowned sequence sentinel bypasses chronological comparison
- confidence: likely

## Replaying a retarget can lose the tween duration used on the original frame
- where: src/values/motion/laws/changes.ts:326 (released)
- scenario: On a taped mix, use a linear tween with a duration callback backed by a host setting. Retarget from 0 to 100 while that setting is 100 ms, commit the change, and probe 50 ms into it to get 50. Set the host setting to 200 ms, seek back before the retarget, and replay it. The original release stores 100 on the live change, but the tape records a separate change without that answer. When the tape recreates the release, it can use 200 ms and show 25 at the same position.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts
- size: function
- cause: recorded motion change misses the resolved duration
- confidence: likely

## Files read

src/values/motion/laws/chain.ts
src/values/motion/laws/changes.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/stretch.ts

<!-- done: 3 findings, files read: 5 -->
