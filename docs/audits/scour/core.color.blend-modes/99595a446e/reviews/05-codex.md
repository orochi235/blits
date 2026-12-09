## Hard mix turns a fully saturated blue layer black over black
- where: src/values/color/oklab.ts:83 (clippedOf)
- scenario: Render `toHex(color(hardMix()).scale!(oklab(0x0000ff), 1), 0x000000)`. The OKLab round trip gives the blue axis about 0.9999999205. Clipping leaves it below 1, so hard mix switches it off and returns black. A full blue axis meets the documented threshold and should stay blue.
- evidence: read
- severity: medium
- size: function
- cause: RGB endpoint roundoff before a discrete threshold
- confidence: sure

## Signed norm loses a half-strength contribution when larger voices cancel
- where: src/values/color/extremes.ts:79 (norm)
- scenario: Fold contributions 1, 0.5, and -1 at full weight through `norm({ power: 64 })`. Adding `0.5 ** 64` to 1 rounds to 1, so the next merge cancels to 0. Folding 1 and -1 first returns 0.5, which is also the signed power sum's intended result in either order.
- evidence: read
- severity: low
- size: design
- cause: intermediate signed power sum rounded before cancellation
- confidence: sure

## Feeding a commuting blend pose into an ordered blend silently drops the layer
- where: src/values/color/stacked-modes.ts:83 (layOn)
- scenario: Use the red pose produced by `color(screen()).scale!(oklab(0xff0000), 1)` as the layer on `color(difference())`, at full weight over black. The fourth axis is the screen tag (-2). The ordered fold reads it as coverage and skips the layer, returning black where difference against black should show the red layer.
- evidence: read
- severity: low
- fix: src/values/color/blend-modes.ts
- size: function
- cause: commuting pose tag read as OKLab coverage
- confidence: sure

## Feeding an ordered blend pose into a commuting blend reads its first layer's green as coverage
- where: src/values/color/blend-modes.ts:141 (foldInto)
- scenario: Use `color(difference()).scale!(oklab(0x000000), 1)` as the layer for `color(multiply())` at full weight over white. The ordered pose holds one opaque black layer, but its fourth number is that layer's green axis (zero). The fold skips the layer and leaves white instead of multiplying by black.
- evidence: read
- severity: low
- fix: src/values/color/stacked-modes.ts
- size: function
- cause: ordered pose axes read as a premultiplied OKLab color
- confidence: sure

## Additive headroom leaks into screen's opacity
- where: src/values/color/blend-modes.ts:141 (foldInto)
- scenario: Merge two opaque white contributions with `color(add())`, then use the resulting pose at quarter weight in `color(screen())` over black. The screen fold multiplies the additive axes of 2 by 0.25 and outputs 0xbcbcbc. Screen's quarter-opacity layer of white should output 0x898989. The same pose is clipped before weighting if sent to a mode with inverted storage, so the source layer's intensity depends on how the destination stores its axes.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: tagged axes bypass gamut clipping when destination uses the same encoding
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 5 findings, files read: 5 -->
