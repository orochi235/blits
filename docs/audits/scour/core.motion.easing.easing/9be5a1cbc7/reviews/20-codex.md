## A backward jump is merged into the continuous descent after it
- where: src/values/motion/easing/stretches.ts:47 (remapStretches)
- scenario: A 100 ms remap of [0, 100] with `{ linear: [0, [1, 0.5], [0.75, 0.5], 0] }` rises to source 100, jumps to 75 at 50 ms, then descends to 0. The returned descent runs from source 100 to 0 over [50, 100] ms. The API promises a separate [50, 50] ms stretch for the jump, so an event walker can tell which source marks the jump crossed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: same-direction merge absorbs a reversing jump
- confidence: sure

## A flat turn in a function easing ends its hold too early
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: Use `u => Math.min(4 * u, 1, 4 * (1 - u))` over a 1024 ms pass. The easing holds its peak from 256 to 768 ms. The first descending sample is at 770 ms, so the turn search brackets [766, 770] ms. Equal probes move the right bound left, and the search returns close to 766 ms. The first stretch should end at 768 ms, with the entire hold assigned to it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the extremum search breaks flat ties toward the start of the bracket
- confidence: sure

## Refining a sampled turn can discard the peak the sampler found
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: Over a 10 second pass, use `u => u / 2 + 0.5 * Math.max(0, 1 - Math.abs(u - 0.5) / 0.0001)` for a brief triangular scrub over a slow ramp. The sample at 5 seconds hits 0.75 and its neighbors are near 0.25. In the peak search, both pairs of initial probes miss the triangle and see only the rising baseline. Two updates to the lower bound put it past 0.5. The search replaces the known 0.75 sample with a point near 0.25, so the stretches can skip marks near 0.75 even though the turn was sampled.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: refinement assumes a unimodal bracket and discards the sampled extremum
- confidence: sure

## A function easing's backward jump has no instantaneous stretch
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: With `u => u < 0.5 ? u : 0.75 - u / 2`, a 100 ms remap of [0, 100] rises toward source 50, stays continuous at 50 ms, and descends. Changing the second arm to `0.5 - u / 2` makes it jump from source 50 to 25 at 50 ms before continuing to descend. The sampler still supplies only a refined turning point and one point at the next sample, so the result folds the 25-unit instantaneous jump into the descent. A host following the stretches cannot identify the marks crossed at the jump itself.
- evidence: read
- severity: low
- fix:
- size: function
- cause: function sampling emits no pair of one-sided values at a discontinuity
- confidence: sure

## A nondecreasing function remap reports negative speed just before leaving a hold
- where: src/values/motion/easing/easing.ts:210 (sideSlope)
- scenario: Give an owner a 1000 ms remap of [0, 1000] with `u => 4 * Math.max(0, u - 0.5) ** 2`. At 499.975 ms its children are still held at 0. The forward slope probe crosses the end of the hold at 500 ms. Its two secants are approximately 0.00005 and 0.0004, which pass the agreement test and extrapolate to about -0.000125. The child clock reports negative speed and `childStands` returns false where its speed should be 0 and it should be standing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the absolute secant tolerance accepts probes that cross a slow transition out of a hold
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 5 findings, files read: 4 -->
