## The pure spring sampler skips short landing windows
- where: src/values/motion/laws/solve.ts:136 (landing)
- scenario: Solve an undamped spring with `stiffness: (2 * Math.PI) ** 2`, `settle: 1`, `from: [1.0125]`, and `to: [0]`. The first interval where both position and speed are within 1 is roughly 25.03–25.12 ms. The search steps from 25 to 26 ms and misses it. A sample at 25.08 ms should already return the landed value.
- evidence: read
- severity: medium
- size: design
- cause: fixed-step search over a nonmonotonic predicate
- confidence: sure

## The pure spring sampler reports Infinity for a slowly decaying spring
- where: src/values/motion/laws/solve.ts:138 (landing)
- scenario: Use `stiffness: 1`, `damping: 0.000001`, `settle: 1`, `from: [1.5, 0]`, and `to: [0, 0]`. The initial energy is 2.25, below the two-axis bound of 4, so `landsAfter` supplies no skip. During the first 100 seconds the energy remains above 2, so the first axis cannot land yet. The loop exhausts its steps and caches Infinity, although damping eventually brings both position and velocity below 1.
- evidence: read
- severity: medium
- size: design
- cause: iteration budget exhaustion treated as proof of nonlanding
- confidence: sure

## Exact speed-settled coasts stop when the exponential underflows
- where: src/values/motion/laws/closed.ts:413 (coastSlowing)
- scenario: Start a coast with velocity 10 and a 10 ms time constant, setting `settleOn: 'speed'` and `settle: 0`. At 8 seconds the exponential underflows to 0 and the cued coast reports landed. A zero threshold is documented to keep the curve exact, and the pure sampler predicts Infinity for the same moving coast.
- evidence: read
- severity: low
- size: line
- cause: rounded zero speed treated as a finite landing at a zero threshold
- confidence: sure

## Perfectly reflecting glides stop at the 256th bounce with speed remaining
- where: src/values/motion/laws/closed.ts:272 (reflected)
- scenario: Start at 0 in bounds [0, 1] with velocity 1000, a 1000 ms time constant, `edge: { reflect: 1 }`, and `settle: 0`. At the 256th wall the remaining speed is about 744, but both the sampler and the rest calculation stop there. The public edge contract keeps all speed at a bounce and continues under friction.
- evidence: read
- severity: medium
- size: design
- cause: bounce count cap changes the trajectory and rest point
- confidence: sure

## A finite spring frequency can round to zero or Infinity before the square root
- where: src/values/motion/laws/laws.ts:39 (springLaw)
- scenario: Use stiffness 1e-200, mass 1e200, damping 0, and release 1 unit away from rest. The natural frequency 1e-200 is representable, but stiffness divided by mass underflows to zero. The underdamped sampler then divides by a zero frequency, yielding NaN even at release and allowing the settle check to snap immediately to the target.
- evidence: read
- severity: low
- size: line
- cause: unscaled stiffness-to-mass division
- confidence: sure

## Overdamped springs can get infinite roots when both roots are representable
- where: src/values/motion/laws/laws.ts:50 (springLaw)
- scenario: Use stiffness 0.25, mass 1, damping 1e308, and release 1 unit away from the target. The roots are approximately -2.5e-309 and -1e308, but the intermediate zeta plus its discriminant overflows, producing negative zero and negative Infinity. The sampler generates NaN rather than following the slow decay.
- evidence: read
- severity: low
- size: function
- cause: unscaled sum in the overdamped root formula
- confidence: sure

## The landing bound overflows for finite landing times at small positive thresholds
- where: src/values/motion/laws/closed.ts:458 (landsAfter)
- scenario: Solve a coast with `stiffness: 0`, `damping: 1`, `velocity: [1]`, `from: [0]`, `to: [0]` and `settle: 1e-310`. The coast meets the threshold in about 714 seconds, but the speed-to-settle ratio overflows before the logarithm. The pure sampler caches Infinity and continues to report moving at 720 seconds. The damped spring branch at line 476 likewise divides energy by the threshold energy before taking the logarithm, and can also round a positive threshold energy to zero first.
- evidence: read
- severity: low
- size: function
- cause: unscaled landing-bound arithmetic
- confidence: sure

## Reconstructing the release from a distant goal can erase the start value
- where: src/values/motion/laws/closed.ts:372 (closed)
- scenario: Release a spring from 1 toward 1e17 at zero velocity with `settle: 0`. At time zero, the stored difference rounds to -1e17, so adding it to the goal writes 0 instead of the supplied release value 1. The pure sampler independently centers the same difference and makes the same error.
- evidence: read
- severity: low
- fix: src/values/motion/laws/solve.ts
- size: function
- cause: cancellation when adding the target back to the offset
- confidence: sure

## A speed threshold can make the true coast rest finite after its intermediate displacement overflows
- where: src/values/motion/laws/closed.ts:57 (coastRest)
- scenario: Release a speed-settled coast at 0 with velocity 1e308, a 2-second time constant and settle 9e307. It should move about 2e307 before stopping. The code multiplies velocity by the time constant before applying the fraction of speed it will lose, making the target Infinity. The sampler repeats the same overflowing product when reconstructing intermediate positions.
- evidence: read
- severity: low
- size: function
- cause: displacement multiplied before applying the speed fraction
- confidence: sure

## A length-settled coast can keep moving past the rest threshold when its initial norm overflows
- where: src/values/motion/laws/closed.ts:406 (coastSlowing)
- scenario: Release a speed-settled coast at [0, 0] with velocity [1.4e308, 1.4e308], a 100 ms time constant, and a length threshold of 1e308. It should stop after about 68 ms when its decaying speed falls below the threshold. The initial norm is Infinity, so multiplying it by any positive decay leaves Infinity and the sampler keeps moving. The rest calculation and landing bound also reuse the overflowing initial norm.
- evidence: read
- severity: low
- size: function
- cause: initial norm rounded to Infinity before scaling or comparison
- confidence: sure

## A stationary spring without stiffness can produce a NaN rest point
- where: src/values/motion/laws/laws.ts:44 (springLaw)
- scenario: Solve a spring with stiffness 0, mass 1e200, damping 1e-200, and `to: [3]` with the default zero velocity. The time constant overflows to Infinity, then the rest calculation multiplies zero speed by Infinity. Sampling at release writes NaN as the landed value instead of keeping the spring at 3.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: design
- cause: unrepresentable time constant stored as a scalar and used in displacement arithmetic
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/spaces.ts

<!-- done: 11 findings, files read: 4 -->
