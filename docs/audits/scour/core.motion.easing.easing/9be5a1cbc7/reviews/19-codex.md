## A packed backward jump loses its zero-duration stretch if the curve keeps descending
- where: src/values/motion/easing/stretches.ts:47 (remapStretches)
- scenario: On a 1000 ms pass over [0, 1000], use { linear: [0, [1, 0.5], [0.75, 0.5], 0] }. The clock rises to 1000, jumps backward to 750 at 500 ms, and then descends to 0. The result merges the jump and descent into one 500–1000 ms stretch from 1000 to 0. The jump should get its own [500, 500] stretch so a timeline can cross the skipped source marks at 500 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: coalescing a reversal jump with the following run
- confidence: sure

## A sampled reversal can turn a held interval into part of the descending stretch
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: Compare the packed easing { linear: [0, [1, 0.25, 0.5], 0] } with the equivalent function u => Math.min(4 * u, 1, 2 * (1 - u)). The packed version correctly ends its rising stretch at 0.5. The sampled version detects the reversal at sample 257, searches from 255/512, and converges to that earlier point because equal plateau readings always move the upper bound. On a 1000 ms pass, the descent starts in the result around 498.05 ms even though the hold belongs entirely to the rising stretch through 500 ms.
- evidence: read
- severity: low
- fix:
- size: function
- cause: extremum search chooses the earlier edge of a plateau
- confidence: sure

## A sampled backward jump is returned as motion over an interval
- where: src/values/motion/easing/stretches.ts:126 (sampled)
- scenario: On a 1000 ms pass, use u => u < 0.5 ? 2 * u : 2 * u - 1. The curve rises, jumps back at 500 ms, and rises again. Consecutive samples expose the reversal. The sampler refines the point just before the jump and then joins it to the sampled value at 500 ms as a descending run of positive duration. A host crossing source marks needs the jump represented by two values at 500 ms, as with equivalent packed points.
- evidence: read
- severity: low
- fix:
- size: function
- cause: sampled reversals carry only one side of a discontinuity
- confidence: sure

## A Bézier cusp reports the same positive speed in both directions
- where: src/values/motion/easing/easing.ts:188 (slopeAt)
- scenario: Remap a voice over [0, 1000] with { bezier: [1, 1.5, 0, 0.5] } and seek to the midpoint. At Bézier parameter 0.5, x has a stationary inflection and y has a local maximum. The forward side goes sharply down and the backward side has positive slope with respect to phase. The centered difference cancels the cusp and returns about +1 in both directions, giving remapped velocity the wrong sign going forward.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: centered Bézier difference discards the requested side
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 4 findings, files read: 4 -->
