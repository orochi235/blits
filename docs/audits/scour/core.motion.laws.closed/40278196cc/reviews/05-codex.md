## A fully elastic glide stops after 256 bounces with speed remaining
- where: src/values/motion/laws/closed.ts:291 (reflected)
- scenario: Glide from 0 at 1000 units/s with ms 325, bounds [0, 1], and edge { reflect: 1 }. At the 256th wall the solver discards roughly 212 units/s and stays at 0. Friction allows 325 units of travel, so the glide should continue reflecting toward a rest at 1.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: fixed bounce cap discards live velocity
- confidence: sure

## The landing search skips a valid settle window between samples
- where: src/values/motion/laws/solve.ts:166 (landing)
- scenario: Solve a spring from [0.998] to [0] with velocity [5.25263157894737], stiffness 10000, damping 200, and settle 1. At 0.5 ms its critical solution has displacement about 0.9993 and zero speed, both within settle. At 0 and 1 ms its speed exceeds 1, so the search skips this first window and at(0.5, ...) wrongly reports the spring as moving. A mix sampled at 0.5 ms can already land it.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/solve.ts
- size: design
- cause: fixed sampling step over a transient settle interval
- confidence: sure

## Exact damped springs return NaNs when sampled at Infinity
- where: src/values/motion/laws/closed.ts:112 (prepare), src/values/motion/laws/closed.ts:164 (solveCritical)
- scenario: Use the Infinity sampling pattern covered by solve.test.ts with solveSpring({ from: [1], to: [0], stiffness: 100, damping: 20, settle: 0 }). Its landing time is Infinity because the curve stays exact. Calling at(Infinity, ...) gives NaN for both value and velocity because the critical solution multiplies zero decay by an infinite polynomial. The limit is position 0 and velocity 0. The damped underdamped form also gives NaN through sin and cos of Infinity.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: damped forms evaluate infinite time without taking the limit
- confidence: sure

## A cued coast can lose its release position when its destination is far away
- where: src/values/motion/laws/closed.ts:400 (closed)
- scenario: Cue a zero-stiffness spring with the release from the distant-rest solveSpring regression in solve.test.ts, using scalar from 1, to 1, velocity 1e16, and damping 1. The absolute rest rounds to 1e16. At release the closed form reconstructs 1e16 + (1 - 1e16) as 0, while the pure sampler returns the authored position 1. Sampling at release should preserve the authored position.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: coast reconstructs the release from a rounded displacement
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 4 findings, files read: 4 -->
