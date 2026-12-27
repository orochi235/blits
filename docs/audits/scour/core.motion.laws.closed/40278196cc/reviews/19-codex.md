## A lossy glide can report incoming velocity at a sampled wall impact
- where: src/values/motion/laws/closed.ts:327 (reflected)
- scenario: Cue a scalar glide at 1 with bounds [0, 1], ms: 1000, velocity: 2 / 0.3, edge: { reflect: 0.3 }, and settle: 0. It bounces immediately off 1 at velocity -2. Sample at 1000 * Math.log(2) ms, when it has traveled exactly one width to 0 in the solver's arithmetic. The travel check reaches the impact branch, but the logarithmic crossing count rounds to 0.9999999999999998 and floors to zero. The sample on the wall returns velocity -1 instead of the reflected +0.3. A retarget that takes this velocity can carry it in the wrong direction.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: flooring an unchecked logarithmic crossing count
- confidence: sure

## An exact undamped settling phase can be rejected as impossible
- where: src/values/motion/laws/landing-bound.ts:89 (stillPhase)
- scenario: Call solveSpring with from: [17], to: [0], stiffness: 3.515625, damping: 0, and settle: 15. The angular frequency is 1.875, so the displacement and scaled-speed limits are 15 and 8 on a radius of 17. At about 261.3105740019884 ms the closed form reads displacement 15 and speed magnitude 15, both within settle. The phase finder computes acos(15 / 17) as 0.48995732625372834 and asin(8 / 17) as 0.4899573262537283, rejects the interval, and makes landsIn(0) report Infinity. This is an analytic rejection before any sampling, so it does not rely on a time step missing the window.
- evidence: read
- severity: low
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: independently rounded inverse-trigonometric endpoints reject a shared phase
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/spaces.ts

<!-- done: 2 findings, files read: 5 -->
