## A piecewise-linear keyframe easing can jump early on the GPU
- where: src/gpu/strays.ts:81 (pointsStray)
- scenario: Ease a keyframe segment with `{ linear: [0, [0, 0.50000001], [1, 0.50000001], 1] }` and sample halfway through. The CPU returns easing progress 0, while the GPU returns 1. Both plateaus pass the comparison and the jump itself is skipped. Its input packs to exactly 0.5, where the GPU chooses the last matching point.
- evidence: read
- severity: medium
- size: function
- cause: skipped discontinuity whose input shifts when packed
- confidence: sure

## The angle role guard misses half-turn ties created during keyframe interpolation
- where: src/gpu/facing.ts:113 (facingOf)
- scenario: Give two equally weighted keys voices the same role and a 360-degree angle. Hold one at 0 and have the other travel linearly from 170 to 189.999999 degrees. Neither stop faces 0 across the wheel, so the channel stays on the GPU. Halfway through, the CPU's second angle is 179.9999995 and the role meets near +90. The packed unwrapped endpoint is 190, so the GPU interpolates to 180 and takes the equal-weight half-turn branch, meeting at -90.
- evidence: read
- severity: medium
- size: design
- cause: eligibility tests stop pairs but overlooks angles between stops
- confidence: sure

## One matching shader parameter set suppresses checks of later parameter sets
- where: src/gpu/twins.ts:156 (judge)
- scenario: Define a shader patch with an f32 parameter k whose WGSL returns 1 and whose JS returns k. Play its with({ k: 1 }) instance alone at full weight until the twin readback passes. Replace it with with({ k: 2 }) and play across several phases. The instances share the runner, so the first instance permanently completes the output check and the second never reports the mismatch.
- evidence: read
- severity: medium
- size: design
- cause: complete check keyed by runner and output without the bound values
- confidence: sure

## Twin-check records accumulate as short-lived runners mix with a persistent runner
- where: src/gpu/twins.ts:242 (checkOf)
- scenario: Keep one half-weight shader voice playing in a development mix, then successively cue and retire distinct shader definitions that also write its channel at half weight. Each distinct pair creates a check keyed by runner IDs in the persistent runner's map. Retiring the other runner and evicting its kernel leaves that entry in the map, so the map grows with the total number of shaders used over the session even when only two are active at once.
- evidence: read
- severity: low
- size: design
- cause: combination checks have no eviction or weak identity for the other members
- confidence: sure

## A steep continuous linear easing can pass the GPU check while its input rounding changes the output
- where: src/gpu/strays.ts:91 (pointsStray)
- scenario: Give a keyframe segment the easing `{ linear: [0, [0, 0.5], [1, 0.50000762939453125], 1] }`. Every control point is representable in f32, so comparing the exact and packed lines at their ends accepts the curve. At segment progress 0.500000025, the CPU easing gives about 0.00328, while the GPU phase rounds to 0.5 and the easing gives 0. A 1,000-unit track moves more than three units apart there.
- evidence: read
- severity: low
- size: function
- cause: the test compares both curves at the same unrounded input
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/met.ts
src/gpu/numbering.ts
src/gpu/reasons.ts
src/gpu/strays.ts
src/gpu/twins.ts
src/gpu/unread.ts

<!-- done: 5 findings, files read: 7 -->
