## The landing search skips a damped spring's first settle window
- where: src/values/motion/laws/solve.ts:189 (landing)
- scenario: Solve a spring from [0.99] to [0] with velocity [5], stiffness 10000, damping 2, mass 1 and settle 1. Around 0.5 ms its position is about 0.991 and its speed is about 0.04, so both are within settle. Its release speed is 5 and its speed at 1 ms is about 4.9 in the opposite direction. The energy bound is zero at release, so the search jumps straight to 1 ms and skips this first window. Sampling the live spring at 0.5 ms lands it, while the solved run still reports it moving at that time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: minimum search step skips transient settle windows
- confidence: sure

## Lossless reflection still runs after the documented 256th impact
- where: src/values/motion/laws/closed.ts:309 (reflected)
- scenario: A glide from 0 at 1000 units/s with ms 1000, bounds [0, 1], edge { reflect: 1 }, and settle 0 travels about 393.47 units by 500 ms. It is still moving at about 606.53 units/s after 393 impacts. The 256-impact behavior described in docs/schema.html:1228 and the prior ruling no longer applies because this version folds the entire distance modulo twice the width with no impact cap. Update the schema to describe the current trajectory.
- evidence: read
- severity: low
- fix: docs/schema.html
- size: line
- cause: impact-count documentation predates the folded solution
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts

<!-- done: 2 findings, files read: 6 -->
