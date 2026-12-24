## The landing search skips a damped spring's first settling window
- where: src/values/motion/laws/solve.ts:189 (landing)
- scenario: Call solveSpring with from: [0], to: [0], velocity: [100], stiffness: 10000, damping: 0.2, and settle: 1. At 15.7 ms the position is about 0.9984 and the speed about 0.0205, so the spring is inside both thresholds. Its initial energy is already below the energy threshold and decreases from there, so the search samples whole milliseconds. At 15 ms and 16 ms the speeds are about 6.96 and 3.02. It brackets no landing in the first swing and at(15.7, value, velocity) reports a moving spring. The first settling window is about 0.2 ms wide, occurs with positive damping, and is reachable by an ordinary fractional-millisecond read. The earlier ruling concerned a roughly 0.2 µs window for an undamped spring.
- evidence: read
- severity: medium
- size: function
- cause: a fixed minimum step skips entire settling intervals
- confidence: sure

## The documented 256-impact limit no longer matches reflecting glides
- where: src/values/motion/laws/closed.ts:310 (reflected)
- scenario: Release a lossless reflecting glide from 0 at 400 units/s in [0, 1], with ms: 1000 and settle: 0. At 2000 ms it has traveled about 345.87 units along its reflected path and still moves at about 54.13 units/s. The schema describes a solver that walks at most 256 bounces. The earlier ruling cited that cutoff in both sampling and aiming, but both now call the uncapped closed form. A caller projecting a long fling gets the uncapped trajectory and rest point. The schema should describe that behavior.
- evidence: read
- severity: low
- fix: docs/schema.html
- size: line
- cause: the schema still describes the previous bounce algorithm
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
<!-- done: 2 findings, files read: 6 -->
