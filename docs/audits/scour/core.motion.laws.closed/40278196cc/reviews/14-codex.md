## Reflecting glides continue beyond the impact limit still described by the schema
- where: src/values/motion/laws/closed.ts:309 (reflected)
- scenario: A glide released from 1 toward the upper edge of [0, 1] at speed 257.5 with ms: 1000, edge: { reflect: 1 }, and settle: 0 bounces immediately and has enough travel for 257 more crossings. The modulo folds the remaining half unit as well. The earlier ruling's reason is outdated for this code: there is no 256-impact cutoff in either the trajectory or the rest calculation, though docs/schema.html:1228 still promises one.
- evidence: read
- severity: low
- fix: docs/schema.html
- size: line
- cause: stale description of the bounce solver
- confidence: sure

## Undamped axis settling can exhaust memory on repeated axes
- where: src/values/motion/laws/landing-bound.ts:103 (stillPhase)
- scenario: Call solveSpring with 32 axes all starting at 1 and heading to 0, stiffness: 0.25, damping: 0, and settle: 0.5. The two allowed intervals for every axis meet at pi/2, with the rounded endpoints even overlapping slightly. Once that overlap enters common, each subsequent axis copies every occurrence of it twice. The first landsIn(0) or at() call can hang or exhaust memory instead of reporting the first landing at about 2094 ms.
- evidence: read
- severity: high
- fix:
- size: function
- cause: duplicate interval intersections
- confidence: sure

## A damped solved spring can report landing one swing late
- where: src/values/motion/laws/solve.ts:190 (landing)
- scenario: Solve a spring from [0.000099] to [0] with velocity [0.000495], stiffness: 10000, damping: 1, and the default settle of 0.0001. Both thresholds hold at 0.5 ms, but the search samples 0 and 1 ms and misses that window. It first finds a still sample at 32 ms, so at(0.5, value, velocity) reports motion even though a cued spring read then settles. Unlike the ruled undamped case, this is a damped spring with a roughly 0.2 ms landing window that a standalone sub-millisecond read can hit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed sampling step skips the first still interval
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts

<!-- done: 3 findings, files read: 6 -->
