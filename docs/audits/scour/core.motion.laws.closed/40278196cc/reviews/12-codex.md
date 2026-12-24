## An exact undamped spring at equilibrium writes NaN when sampled at infinity
- where: src/values/motion/laws/closed.ts:104 (prepare)
- scenario: Follow the infinite-time sampling pattern in test/values/motion/laws/solve.test.ts with `solveSpring({ to: [3], damping: 0, settle: 0 })`. With the default start and velocity, its exact trajectory is position 3 and velocity 0 at every time. `at(Infinity, value, velocity)` returns false as expected for an exact run but writes NaN to both arrays because the undamped form evaluates its trigonometric terms at infinity even for a stationary axis.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: stationary axes evaluated using undefined infinite-time phase
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts

<!-- done: 1 findings, files read: 6 -->
