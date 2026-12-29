## The turn iterator can repeat a period boundary and skip the first settling window
- where: src/values/motion/laws/turns.ts:55 (turnsOf)
- scenario: Solve `{ from: [1], to: [0], stiffness: 1600, damping: 0.01, settle: 0.9969433850110171 }`. At the seventh half-period, about 549.77871867336 ms, dividing the boundary by the period rounds just below 7. The iterator takes cycle 6 and its fallback returns that same boundary again. The displacement and speed are both below the threshold around 550.40359046575 ms, but the search spins through its turn budget at the repeated boundary, then a 2 ms fallback step misses that window. At that time `at` should already return true with value and velocity zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the period rollover does not enforce a strictly later turn
- confidence: sure

## A coast sampled at its exact landing time can still return the moving pose
- where: src/values/motion/laws/solve.ts:193 (landing)
- scenario: Solve `{ from: [0], to: [0], velocity: [Math.E], stiffness: 0, damping: 1, settle: 1 }` and call `at(1000, value, velocity)`. The distance left and speed both equal 1 at one second, so the coast should return true and write its rest at Math.E with zero velocity. Bisection stops with an upper endpoint around 1000.000000907 ms, which the sampler caches as the landing time. At 1000 ms it therefore returns false, writes Math.E minus 1, and leaves speed at 1.
- evidence: read
- severity: low
- fix:
- size: line
- cause: bisection stops at a relative time tolerance and treats the upper estimate as exact
- confidence: sure

## Files read

src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/turns.ts

<!-- done: 2 findings, files read: 3 -->
