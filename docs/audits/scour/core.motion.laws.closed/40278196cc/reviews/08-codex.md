## Zero-settle bounded glides can report an asymptote as a finite stop
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Use a bounded glide with `from: 0, velocity: 400, ms: 250, bounds: [-200, 200], settle: 0`. Its goal is 100 and it never hits an edge. At 200 seconds the decay underflows to zero, so both residuals are zero and `closed` reports landed solely because the form is BOUND. The zero-settle curve has no finite landing here, just as it would with the bounds omitted.
- evidence: read
- severity: low
- fix:
- size: function
- cause: zero-settle landing inferred from rounded residuals
- confidence: sure

## An exact reflecting glide never reports the hard stop at coincident bounds
- where: src/values/motion/laws/closed.ts:407 (closed)
- scenario: Release a glide from `-10` at `100` units/s with `ms: 1000, bounds: [0, 0], edge: { reflect: 0.5 }, settle: 0`. At about 105 ms it reaches the only permitted position. The zero-width branch of `reflected` writes position and velocity 0 forever, but `closed` always returns false for REFLECT with zero settle. The physical stop should report landed, as the equivalent hard-stop glide does.
- evidence: read
- severity: low
- fix:
- size: function
- cause: zero-settle landing keyed to form instead of hard-stop state
- confidence: sure

## Standalone springs can miss the first landing window
- where: src/values/motion/laws/solve.ts:189 (landing)
- scenario: Solve a critical spring with `from: [1.0001], to: [0], velocity: [-0.99], stiffness: 100, damping: 20, settle: 1`. At 0.11 ms the displacement is about 0.99999 and the speed about 0.999, so it has entered both thresholds. At 0 ms its displacement is above the threshold, and at the next sample, 1 ms, its speed is already above the threshold again. The search misses the first window, so `at(0.11, ...)` returns false and `landsIn(0)` points to a later stop. The same sampling gap affects undamped length-settled runs, which bypass the analytic phase search.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/landing-bound.ts
- size: design
- cause: minimum time step can jump over an entire settling interval
- confidence: sure

## Exact bounded springbacks return NaN at infinite sample time
- where: src/values/motion/laws/closed.ts:257 (springBack)
- scenario: Cue and probe the exact bounded glide starting at -60 with bounds [0, 500] and stiffness 300 from the springback test in `test/values/motion/motion.test.ts`. Call the glide's `read(subject, Infinity)`. Its decay is zero and its polynomial is infinite, giving NaN for position and velocity. The equivalent exact critical spring sampled at Infinity gives the limiting position 0 and velocity 0.
- evidence: read
- severity: low
- fix:
- size: function
- cause: springback lacks an infinite-time limit
- confidence: sure

## Cued coasts can lose their starting position when the rest point is distant
- where: src/values/motion/laws/closed.ts:430 (closed)
- scenario: Cue a scalar spring using the distant-rest regression inputs from `test/values/motion/laws/solve.test.ts`: from 1, to 1, velocity 1e16, stiffness 0 and damping 1. At release the stored rest is 1e16, the reconstructed displacement is -1e16, and the result is 0. The standalone sampler returns the authored start 1 for these inputs, as the cue should.
- evidence: read
- severity: low
- fix:
- size: function
- cause: release position rebuilt from a rounded rest-relative displacement
- confidence: sure

## A cached nested vector space can lose its contribution to length settling across copies
- where: src/values/motion/laws/spaces.ts:132 (spaceOf)
- scenario: With two installed copies of blits, use copy A to cue a motion on an inner `vec(quat(), sum())`, populating the shared space cache. Then use copy B to cue a length-settled spring on `vec(inner, sum())` with the quaternion unchanged, each scalar 0.8 from its goal, zero initial velocity and settle 1. Copy B reads A's cached inner space but its own member-space table cannot flatten that space. The nested solver ignores the parent's residual accumulator and settles independently. The parent sees only its outer scalar's residual and snaps at release, although the joint distance is about 1.13 and exceeds settle. Constructing both spaces in one copy includes both residuals.
- evidence: read
- severity: low
- fix: src/engine/fold/vec/memberspace.ts
- size: design
- cause: shared space cache paired with copy-local decomposition metadata
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 6 findings, files read: 4 -->
