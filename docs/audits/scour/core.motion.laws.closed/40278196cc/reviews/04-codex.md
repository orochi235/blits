## A reflecting glide can stop at a wall while it still has most of its speed
- where: src/values/motion/laws/closed.ts:291 (reflected)
- scenario: Cue a scalar glide from 0 at 1000 units/s with bounds [0, 1], ms: 1000, and edge: { reflect: 1 }. Each traversal loses 1 unit/s to friction. At the 256th impact, about 296 ms after release, the glide stops at 0 despite still having 744 units/s to carry into the next traversal. Full reflection should preserve the speed at impact.
- evidence: read
- severity: medium
- size: function
- cause: bounce cap forcibly zeroes remaining velocity
- confidence: sure

## solveSpring can skip its first landing window
- where: src/values/motion/laws/solve.ts:166 (landing)
- scenario: Solve from [1.4142] to [0] with stiffness: 1, damping: 0, and settle: 1. Both displacement and speed are within 1 around 785.398 ms, for about 0.019 ms. The undamped landing bound is zero, so the search checks 785 and 786 ms and misses the window. at(785.398, ...) returns false and landsIn(0) skips a valid first landing.
- evidence: read
- severity: medium
- size: design
- cause: fixed sampling interval across nonmonotonic settle windows
- confidence: sure

## An undamped spring with incompatible axis phases performs over 100,000 solves on its first query
- where: src/values/motion/laws/solve.ts:150 (landing)
- scenario: Solve from [1.2, 1.2 / Math.sqrt(2)] to [0, 0] with velocity [0, -1.2 / Math.sqrt(2)], stiffness: 1, damping: 0, and settle: 1. Each axis can meet both thresholds alone, but their phases differ by 45 degrees and their qualifying windows are only about 23 degrees wide, repeating every 90 degrees. The axis-by-axis energy check returns a zero bound forever. A single at(0, ...) or landsIn(0) evaluates at least 100,000 samples and continues with doubled steps until time overflows. The run can determine that the repeating windows never overlap without searching past a period.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/solve.ts, src/values/motion/laws/landing-bound.ts
- size: design
- cause: unbounded periodic search with no simultaneous-axis feasibility test
- confidence: sure

## A cued coast can change position at the instant of release
- where: src/values/motion/laws/closed.ts:400 (closed)
- scenario: Cue a spring with the same coast inputs used by the release-position regression in test/values/motion/laws/solve.test.ts:164, from [1] with velocity [1e16], stiffness: 0, and damping: 1. The stored goal rounds from 1 + 1e16 to 1e16, and the release displacement rounds to -1e16. At release e is 1 and adding the goal back gives 0. solveSpring returns the original position 1 for the same sample.
- evidence: read
- severity: low
- size: function
- cause: release reconstructed from rounded world-space rest
- confidence: sure

## An exact critically damped spring returns NaN at its infinite-time limit
- where: src/values/motion/laws/closed.ts:164 (solveCritical)
- scenario: Use the infinite-time sampling pattern in test/values/motion/laws/solve.test.ts:180 with solveSpring({ from: [1], to: [0], stiffness: 1, damping: 2, settle: 0 }). at(Infinity, ...) reaches the critical form with a decay of zero and multiplies it by an infinite linear term. Both outputs become NaN. The exact curve tends to position 0 and velocity 0 even though it has no finite landing time.
- evidence: read
- severity: low
- size: function
- cause: infinite-time polynomial evaluated before exponential limit
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 5 findings, files read: 4 -->
