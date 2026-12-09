## Hard mix can turn an opaque blue layer over black entirely black
- where: src/values/color/stack-blends.ts:139 (STACKED.hardMix)
- scenario: Fold `oklab(0x0000ff)` at full weight with `color(hardMix())` and render over black. The RGB-to-OKLab round trip reconstructs the blue component at about 0.99999992, which passes through the gamut clamp unchanged. The hard threshold therefore switches blue off and returns black. The original blue component is exactly 1, so the blue axis should switch on at the documented inclusive threshold.
- evidence: read
- severity: medium
- fix: src/values/color/oklab.ts, src/gpu/wgsl/over.ts
- size: function
- cause: hard threshold applied after a lossy color conversion
- confidence: sure

## Converting between ordered and commuting blends silently drops the color
- where: src/values/color/stacked-modes.ts:83 (layOn)
- scenario: Take the red pose produced by `color(screen())` and pass it through `color(difference()).scale(pose, 1)`. The ordered fold interprets the screen tag as negative coverage, leaves the stack empty, and renders black over black. In the reverse direction, scaling a one-layer opaque red difference pose through `color(screen())` reads the layer's green axis as coverage and also drops it. The commuting modes already support passing a folded color to another mode, and an opaque one-layer pose has an unambiguous red source in both conversions.
- evidence: read
- severity: medium
- fix: src/values/color/blend-modes.ts
- size: function
- cause: each fold recognizes only its own family of encoded poses
- confidence: sure

## Additive headroom can make a screen fold turn bright layers black
- where: src/values/color/blend-modes.ts:147 (foldInto)
- scenario: Create a double-white additive pose with `color(add()).merge(oklab(0xffffff), oklab(0xffffff))`, scale it at weight 1 through `color(screen())`, then merge the resulting screen pose with itself. The additive axes of 2 carry through because both modes use the same axis orientation, and the next screen fold computes `2 + 2 - 2 * 2 = 0`. It renders black over black even though screening a white layer over white should stay white. Cross-mode conversion into an inverted mode already clips these axes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cross-mode gamut clipping depends on axis orientation
- confidence: sure

## A quiet norm voice disappears when two louder voices cancel
- where: src/values/color/extremes.ts:79 (norm.merge)
- scenario: Cue three full-weight voices on `norm({ power: 40 })` in the order 2, 0.5, -2. The first merge adds `0.25 ** 40` to 1 in normalized power space, which rounds to 1. The last merge then cancels to 0. The documented signed-power sum cancels the two loud voices and leaves 0.5, which also comes out of the current implementation when those voices are cued first.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: design
- cause: intermediate folds discard small signed-power terms before cancellation
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 4 findings, files read: 5 -->
