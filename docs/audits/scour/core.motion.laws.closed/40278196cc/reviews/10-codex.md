## The length-settled spring search skips valid landing windows
- where: src/values/motion/laws/solve.ts:189 (landing)
- scenario: Call solveSpring with from: [1.4142], to: [0], stiffness: 1, damping: 0, settle: 1, and settleBy: 'length'. Both absolute displacement and absolute speed are below 1 at t = 785.398 ms, and the first qualifying window lies entirely between 785 and 786 ms. The length branch samples at whole milliseconds and skips it, so at(785.398, value, velocity) returns false and landsIn(0) reports a later landing. On one axis the documented equivalent settleBy: 'axis' uses the phase solver and lands in this window.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/landing-bound.ts
- size: design
- cause: point sampling can skip a whole interval where the spring can settle
- confidence: sure

## A reflecting glide at a collapsed bound never reports its hard stop with settle zero
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Cue a scalar glide from 0 with velocity 100, bounds [0, 0], edge: { reflect: 0.5 }, and settle: 0. The collision has no room for a rebound. reflected writes position 0 and velocity 0 from the first sample forever, but closed always returns false for this law with settle zero, so the cue never reports landed. The exact hard stop should count as a landing, as it does for edge: 'stop'.
- evidence: read
- severity: low
- size: function
- cause: the zero-settle landing check only enables bounded spring and stop laws
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 2 findings, files read: 4 -->
