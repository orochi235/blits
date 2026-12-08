## Norm overflows or underflows for finite inputs with large powers
- where: src/values/color/extremes.ts:78 (norm)
- scenario: `norm({ power: 1024 }).merge(2, 2)` returns Infinity because each power overflows, though the result should be about 2.00135. With the same power, merging two contributions of 0.25 returns 0 instead of about 0.25017.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: exponentiation before normalizing by the larger magnitude
- confidence: sure

## CSS collapses ordered layers that cancel when applied separately
- where: src/values/color/stacked-modes.ts:188 (stackCss)
- scenario: Two opaque white difference layers over black turn it white and then black in `toHex`. `css` returns one opaque white layer, and `blendMode` applies difference once, so the browser shows white. This discrepancy occurs even at black and white, where the documented difference between gamma and linear blending does not explain it.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts, src/values/color/color.ts
- size: design
- cause: averaging layers before an order-dependent operation
- confidence: sure

## Hard Mix turns an opaque white layer over black red
- where: src/values/color/stack-blends.ts:139 (STACKED.hardMix)
- scenario: Cue `oklab(0xffffff)` at full opacity on `color(hardMix())` and render over `0x000000`. The OKLab round-trip leaves green and blue at about 0.999999981 and 0.999999739, while red clips to 1. The threshold outputs red even though all three white source axes should meet the threshold.
- evidence: read
- severity: medium
- fix: src/values/color/oklab.ts, src/gpu/wgsl/over.ts
- size: function
- cause: exact threshold on approximate linear RGB
- confidence: sure

## Stacked color silently loses layer capacity across package copies
- where: src/values/color/stacked-modes.ts:32 (capacities)
- scenario: Pass `overlay({ layers: 6 })` from one installed copy to `color()` from another in the same realm. The mode name survives, but the second copy looks up the rule in its own WeakMap and creates a four-layer channel that omits layers five and six.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: package-local rule metadata
- confidence: sure

## Very small positive coverages store NaN as the layer color
- where: src/values/color/oklab.ts:75 (clippedOf)
- scenario: A color contribution `[Number.MIN_VALUE, 0, 0, Number.MIN_VALUE]` represents a white layer at positive coverage. Dividing 1 by its coverage overflows, and multiplying the zero chroma components by Infinity produces NaN. An ordered stack then stores NaN RGB and can turn a colored backdrop black through `toHex`, even though this opacity should make no visible difference.
- evidence: read
- severity: low
- fix:
- size: line
- cause: reciprocal overflow during unpremultiplication
- confidence: sure

## A free blend pose changes color when folded by a mode with the opposite encoding
- where: src/values/color/blend-modes.ts:145 (foldInto)
- scenario: Feed the result of `color(multiply()).scale(oklab(0x000000), 1)` into `color(screen()).scale(pose, 1)`. The tagged multiply pose stands for a black layer, but its stored axes are all 1. Screen uses those axes directly and yields a white layer over black. It should screen with the black layer the tagged value represents.
- evidence: read
- severity: low
- fix:
- size: function
- cause: reusing source-mode axes as destination-mode axes
- confidence: sure

## An opacity that rounds to zero occupies an ordered layer slot
- where: src/values/color/stacked-modes.ts:87 (layOn)
- scenario: On `color(overlay({ layers: 1 }))`, cue black with coverage `1e-200` and voice weight `1e-200`, then cue an opaque white layer. The first layer's computed opacity is 0 but it still takes the only slot, so the visible white layer is dropped. A layer with no opacity should be skipped.
- evidence: read
- severity: low
- fix:
- size: line
- cause: filtering coverage and weight before their product underflows
- confidence: sure

## Files read
src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts
<!-- done: 7 findings, files read: 5 -->
