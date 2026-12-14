## A bounded glide returns NaN at infinite read time after spring-back
- where: src/values/motion/laws/closed.ts:252 (solveBound)
- scenario: Cue a glide from 50 at 200 units/s with ms 1000 and bounds [0, 100], then probe the subject and call read(subject, Infinity). It crosses 100 and enters the default spring-back branch, where zero exponential decay multiplies the infinite elapsed time and returns NaN for position and velocity. It should give the limiting position 100 and velocity 0. An outside release such as 120 at velocity 0 gives the same NaNs via springBack, including with a reflecting edge.
- evidence: read
- severity: low
- fix:
- size: function
- cause: bounded spring branches evaluate the critical polynomial at infinite time
- confidence: sure

## A reflecting glide on coincident bounds never reports its exact stop
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Cue a glide from 5 at 100 units/s with bounds [5, 5], edge { reflect: 1 }, and settle 0. The zero-width branch of reflected pins it at 5 with zero velocity from impact onward. closed nonetheless returns false forever, whereas the same physical stop with edge 'stop' reports landed. Settle 0 should keep the exact curve, whose collision has already stopped this subject permanently.
- evidence: read
- severity: low
- fix:
- size: function
- cause: exact landing recognizes bounded stops solely by law tag
- confidence: sure

## The solved spring can skip its first settling window
- where: src/values/motion/laws/solve.ts:189 (landing)
- scenario: Solve a one-axis spring with from [0.9999], to [0], velocity [1.0001], stiffness 1, damping 0.1 and settle 1. The speed falls through 1 at about 0.091 ms, before the displacement rises through 1 at about 0.100 ms. Both satisfy settle at 0.095 ms, but the solver steps directly from 0 to 1 ms and misses that window. landsIn(0) gives a later landing, and at(0.095) still returns false, although a cued spring sampled then snaps to rest.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/landing-bound.ts
- size: design
- cause: the minimum sampling step can jump across a nonmonotonic settling window
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 3 findings, files read: 4 -->

