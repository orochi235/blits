## A reflected glide can report its incoming velocity at a wall it has already reached
- where: src/values/motion/laws/closed.ts:327 (reflected)
- scenario: Give a glide `from: 0.3125`, `velocity: 1`, `ms: 1000`, `bounds: [0, 0.3125]`, `edge: { reflect: 0.625 }`, and `settle: 0`. It bounces at the upper edge at release. Read at `1000 * Math.log(2)` ms. The post-bounce coast has traveled exactly the width in the solver's arithmetic, but the logarithmic crossing count is 0.9999999999999999 and floors to zero. The result is at the lower edge with velocity -0.3125. It should have turned and have velocity +0.1953125, consistent with the first-impact and perfect-reflection branches at equality. A push that takes this velocity can continue in the wrong direction.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: flooring a rounded logarithmic impact count without checking the reconstructed crossing
- confidence: sure

## The undamped axis solver rejects a reachable settling phase at the threshold
- where: src/values/motion/laws/landing-bound.ts:89 (stillPhase)
- scenario: Call `solveSpring({ from: [-8], to: [0], velocity: [-0.5], stiffness: 0.0625, damping: 0, settle: 2 })`. Its axis can reach position -2 and velocity +2 together near 6283.185307179587 ms. At that time the closed form in doubles gives position about -1.9999999999999987 and speed 2, so both pass settle. The analytic solver reports `landsIn(0) === Infinity` and never lands because its independently rounded `acos` and `asin` endpoints differ by one ulp in the wrong order. This is a rejection by the analytic phase calculation, independent of the earlier ruling about a millisecond sampler skipping a window.
- evidence: read
- severity: low
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: independently rounded endpoints invert a coincident phase window
- confidence: sure

## Length settling can reject an undamped spring that reaches both thresholds
- where: src/values/motion/laws/landing-bound.ts:159 (stillLengthPhase)
- scenario: Call `solveSpring({ from: [-15], to: [0], velocity: [-15], stiffness: 9, damping: 0, settle: 15, settleBy: 'length' })`. Around 214.50036959776142 ms its closed-form position is -15 and speed is about 14.999999999999995, so both lengths satisfy settle. The analytic length solver instead returns Infinity because its scaled squared-speed lower bound rounds to 0.4444444444444445 and its squared-position upper bound rounds to 0.4444444444444444. This rejects a phase that the closed form accepts before any time sampling is involved.
- evidence: read
- severity: low
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: rounding in the scaled energy comparison inverts coincident limits
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/spaces.ts

<!-- done: 3 findings, files read: 5 -->
