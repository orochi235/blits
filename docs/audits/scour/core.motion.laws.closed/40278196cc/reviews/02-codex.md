## The landing search skips sub-millisecond settling windows
- where: src/values/motion/laws/solve.ts:136 (landing)
- scenario: Solve a spring from [1.00000001] to [0] with stiffness (1000 * Math.PI) ** 2, damping 0 and settle 1. There is a window just before the first 1 ms turning point where distance and speed are both below 1. Every integer-ms sample is instead at a turning point with distance above 1. landsIn(0) returns Infinity, so at() never reports landing.
- evidence: read
- severity: medium
- size: design
- cause: minimum polling step exceeds the settling window
- confidence: sure

## Undamped axis settling checks each axis at a different feasible phase
- where: src/values/motion/laws/closed.ts:493 (everStill)
- scenario: With stiffness 1, damping 0, settle 1, from [1.4,1.4 / Math.sqrt(2)], to [0,0] and velocity [0,1.4 / Math.sqrt(2)], each axis passes the energy test, but their feasible phase windows are disjoint. The landing search runs all 100,000 samples before returning Infinity even though the initial state can rule out landing.
- evidence: read
- severity: low
- size: function
- cause: independent per-axis energy tests omit the common phase
- confidence: sure

## Spring frequency overflows before its square root
- where: src/values/motion/laws/laws.ts:39 (springLaw)
- scenario: With stiffness 1e200, mass 1e-200 and damping 0, the natural frequency is the finite 1e200. k / m overflows before the square root, and the resulting underdamped law yields NaN even at release. The inverse parameter scales can instead round a nonzero frequency to zero.
- evidence: read
- severity: low
- size: line
- cause: stiffness-to-mass ratio is formed at full scale
- confidence: sure

## The landing search declares slow springs permanently in motion
- where: src/values/motion/laws/solve.ts:105 (landing)
- scenario: Solve a spring from [2] to [0] with stiffness 0.0001, damping 0 and settle 1. Its speed is always below settle and its distance first reaches 1 after about 104,720 ms. The search stops just short of 100,000 ms and caches Infinity. Consequently landsIn(0) returns Infinity and at(110000, ...) reports motion instead of returning the settled target.
- evidence: read
- severity: medium
- size: design
- cause: fixed search budget treated as proof of no landing
- confidence: sure

## Distance-to-target cancellation loses the release position
- where: src/values/motion/laws/closed.ts:371 (closed)
- scenario: Sample a spring with from 1, to 1e16 and zero initial velocity at release. Computing 1 - 1e16 rounds to -1e16, so adding the target back returns 0 instead of 1. solveSpring reconstructs its position the same way and returns the same wrong start.
- evidence: read
- severity: low
- fix: src/values/motion/laws/solve.ts
- size: function
- cause: reconstruction exclusively from rounded target-relative distance
- confidence: sure

## The energy bound can report Infinity for a spring that lands
- where: src/values/motion/laws/closed.ts:471 (landsAfter)
- scenario: Solve a default spring from [1e155] to [0]. Its initial state and damped trajectory are finite, and it decays into the default settle tolerance. Squaring its initial displacement overflows, so landsAfter returns Infinity on the first sample. solveSpring caches that as a permanent failure to land.
- evidence: read
- severity: low
- size: function
- cause: unscaled energy and energy ratio
- confidence: sure

## Strong overdamping can erase or reverse the supplied release velocity
- where: src/values/motion/laws/closed.ts:171 (solveOver)
- scenario: Solve from [1] to [0] with stiffness 1, damping 1e16, mass 1 and velocity [1]. The slow-mode coefficient rounds to 1 and the fast-mode coefficient computed as 1 minus that coefficient rounds to zero. The sample at release returns velocity near -1e-16 instead of 1, and the fast transient is lost.
- evidence: read
- severity: low
- size: line
- cause: fast-mode coefficient computed by subtracting nearly equal positions
- confidence: sure

## Extreme but finite spring options can produce an infinite fast root
- where: src/values/motion/laws/laws.ts:50 (springLaw)
- scenario: With stiffness 1e-4, mass 1 and damping 2e306, the physical fast root is approximately -2e306 and the slow root approximately -5e-311. The finite zeta and s are each approximately 1e308, so adding them overflows before multiplication by w0. The infinite root contaminates even the release sample through exp(-Infinity * 0).
- evidence: read
- severity: low
- size: function
- cause: overdamped roots use an unscaled intermediate sum
- confidence: sure

## The damping-ratio denominator can discard finite damping
- where: src/values/motion/laws/laws.ts:42 (springLaw)
- scenario: Set stiffness, damping and mass all to 1e308. Their common scale cancels from the spring equation, so the law should match stiffness 1, damping 1 and mass 1. The square-root fallback gives approximately 1e308 for the root of k times m, then doubling it gives Infinity, producing an undamped oscillator instead of a damped spring.
- evidence: read
- severity: low
- size: line
- cause: doubling the denominator before division
- confidence: sure

## Speed settling can remain active after every axis stops
- where: src/values/motion/laws/closed.ts:411 (coastSlowing)
- scenario: Solve a spring with stiffness 0, mass 1, damping 1e8, from and to [0,0], velocity [1.5e308,1.5e308], settleBy 'length', settleOn 'speed' and settle 1. The initial norm overflows, but the coast's positions and the velocities on each axis stay representable, and its speed falls below 1 within 1 ms. The comparison uses Infinity times the exponential, which stays Infinity and then becomes NaN when the exponential underflows. The coast never reports settling.
- evidence: read
- severity: low
- size: function
- cause: initial norm overflow before decay and threshold comparison
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 10 findings, files read: 4 -->
