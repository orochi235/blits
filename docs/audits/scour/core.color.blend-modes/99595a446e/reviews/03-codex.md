## Norm can turn two ordinary contributions into zero or infinity
- where: src/values/color/extremes.ts:78 (norm)
- scenario: Two voices each contributing 0.5 at full weight under norm({ power: 1100 }) give 0, though the result should be slightly above 0.5. Two voices each contributing 2 give Infinity instead of slightly above 2. The documented finite powers include 1100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: exponentiates unnormalized magnitudes before adding them
- confidence: sure

## Subnormal coverage can turn an effectively invisible layer into black output
- where: src/values/color/oklab.ts:74 (clippedOf)
- scenario: Fold an authored black contribution [0, 0, 0, Number.MIN_VALUE] through color(multiply()) at full weight, then render over white. Unpremultiplication multiplies each zero by an infinite reciprocal, the NaNs persist through clipping and blending, and byte conversion returns black. This coverage should leave the white backdrop unchanged at byte precision.
- evidence: read
- severity: low
- fix:
- size: line
- cause: computes the reciprocal of coverage before unpremultiplying
- confidence: sure

## Min can put a valid midpoint at the bottom of the range
- where: src/values/color/extremes.ts:38 (min)
- scenario: With bounds [-Number.MAX_VALUE, Number.MAX_VALUE], a voice at the bottom bound with weight 0.5 should contribute 0. Subtracting the rest value first overflows to -Infinity, so the mix clamps the result to the bottom bound.
- evidence: read
- severity: low
- fix:
- size: line
- cause: takes the difference between opposite finite extremes before weighting
- confidence: sure

## Hard mix drops channels when opaque white is laid over black
- where: src/values/color/stack-blends.ts:139 (STACKED.hardMix)
- scenario: With color(hardMix()), lay oklab(0xffffff) at full weight over 0x000000. The matrix round trip leaves the source's linear blue just under 1, and clipping keeps that value. The hard-mix threshold makes the blue byte 0 instead of 255, although white plus black should meet the threshold on all three axes.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/over.ts
- size: line
- cause: applies an exact discontinuous threshold after an approximate color conversion
- confidence: sure

## A layer limit can exceed the maximum size of the array that stores it
- where: src/values/color/stacked-modes.ts:237 (rule)
- scenario: overlay({ layers: 1073741824 }) passes validation, then wrapping it in color() attempts to append over four billion elements to its rest array. The requested length 4294967298 is impossible for a JavaScript array. Construction can exhaust memory or stall before reaching the array-length exception.
- evidence: read
- severity: low
- fix:
- size: line
- cause: validates the layer count without bounding the derived array length
- confidence: sure

## A layer whose effective opacity rounds to zero can block a visible layer
- where: src/values/color/stacked-modes.ts:88 (layOn)
- scenario: In color(overlay({ layers: 1 })), fold a black contribution with coverage 0.25 at weight Number.MIN_VALUE, then a full-weight opaque white contribution. The first layer's opacity underflows to zero but still takes the only slot. The white layer is dropped, so rendering over mid-gray leaves it unchanged instead of brightening it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: checks the factors for positive opacity but never checks their product
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 6 findings, files read: 5 -->
