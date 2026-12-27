## Axis settling rejects an undamped spring that can land exactly on both thresholds
- where: src/values/motion/laws/landing-bound.ts:89 (stillPhase)
- scenario: `solveSpring({ from: [1], to: [0], velocity: [7], stiffness: 1, damping: 0, settle: 5 })` starts above the speed threshold. At phase `atan(3/4)` its distance and speed both equal 5, so it can land there. The analytic solver compares `acos(5 / hypot(1, 7))` and `asin(5 / hypot(1, 7))`, which round in opposite directions, discards the single-point window, and returns Infinity from `landsIn(0)`. This happens in the analytic undamped path before any millisecond landing search.
- evidence: read
- severity: low
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: independently rounded endpoints reject an inclusive threshold
- confidence: sure

## A lossy glide can report the incoming velocity after reaching its second wall
- where: src/values/motion/laws/closed.ts:327 (reflected)
- scenario: A glide with `from: 1, velocity: 10, ms: 1000, bounds: [0, 1], edge: { reflect: 0.3 }, settle: 0` reflects at release and starts toward 0 at speed 3. Read at 405.46510810816443 ms, just past the next crossing at `1000 * log(3/2)`. The distance test reaches the second wall, but the log quotient rounds down to 0.9999999999999998, so the sample reports roughly -2 units/s at 0, where the reflection should give roughly +0.6 units/s.
- evidence: read
- severity: low
- fix: src/values/motion/laws/closed.ts
- size: function
- cause: logarithmic count rounds below a crossing already reached
- confidence: sure

## Two copies of blits disagree on the motion space of the same ink channel
- where: src/values/motion/laws/spaces.ts:132 (spaceOf)
- scenario: Use one `ink()` channel in the kits of two same-release module graphs, as supported by the copy interoperability tests. Cue the same ink spring on both mixes for disjoint subjects while the first voice is playing. Both graphs recognize the channel's hue lerp through the shared registry, but `spaceOf` returns each graph's own unregistered `HUE` object. The second cue fails the space compatibility check even though the channel and its arithmetic are identical. Equivalent packed ink members built by different copies have the same problem with `PACKED_INK` identity.
- evidence: read
- severity: low
- fix: src/values/motion/laws/spaces.ts
- size: design
- cause: hue solvers have module-local identities in cross-copy compatibility checks
- confidence: sure

## Length settling rejects an undamped spring whose energy exactly permits landing
- where: src/values/motion/laws/landing-bound.ts:159 (stillLengthPhase)
- scenario: `solveSpring({ from: [7], to: [0], velocity: [23], stiffness: 1, damping: 0, settle: 17, settleBy: 'length' })` can land at phase `atan(8/15)`, where its distance and speed both equal 17. The normalized center rounds above `(17 / 23) ** 2`; the resulting positive low bound and negative high bound make the analytic length solver report Infinity.
- evidence: read
- severity: low
- fix: src/values/motion/laws/landing-bound.ts
- size: function
- cause: rounded normalized energy rejects a feasible equality
- confidence: sure

## Files read

src/values/motion/laws/closed.ts
src/values/motion/laws/coast.ts
src/values/motion/laws/forms.ts
src/values/motion/laws/landing-bound.ts
src/values/motion/laws/spaces.ts

<!-- done: 4 findings, files read: 5 -->
