## CSS loses additive headroom on partially covered traveled layers
- where: src/values/color/blend-modes.ts:360 (blendCss)
- scenario: Make a bright layer by merging two opaque whites with color(add()), then interpolate halfway to its transparent rest. The traveled pose has linear intensity 1 on each axis at coverage 0.5, so toHex over black gives white. css and blendMode instead produce an above-white OKLab source with alpha 0.5 and plus-lighter. An sRGB browser maps the source to white before applying its alpha, so even over black only a half-strength source is added. The CSS representation needs to carry the stored additive intensity into compositing. This discrepancy occurs with white and black, independently of the documented midtone differences.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: additive CSS encodes unweighted headroom as an out-of-gamut source color
- confidence: sure

## Straight blend travel picks up color from a fully transparent averaged pose
- where: src/values/color/blend-modes.ts:213 (asColor)
- scenario: Fold opaque white and black with authored coverage -1 through ink(), using the signed authored coverage supported by test/ink.test.ts. The resulting [1, 0, 0, 0, 0] renders transparent. Use that pose as the first key for color(screen()) and opaque black for the second. Halfway through, asColor passes the transparent pose's residual lightness into straight premultiplied interpolation, giving [0.5, 0, 0, 0.5] and screening in white at half opacity. It should behave like a fade from transparent to black. Straight ordered blend travel uses the same conversion.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: zero-coverage contributions retain residual premultiplied components during travel
- confidence: sure

## Norm can leave a large residual when equal-strength voices cancel exactly
- where: src/values/color/extremes.ts:110 (norm)
- scenario: Extend the norm({ power: 40 }) case in test/values/color/extremes.test.ts to four full-weight voices, cued with values 1, 1, -1, -1. Their signed powers cancel exactly, but the CPU fold gives about -0.445. Cue the same voices as 1, -1, 1, -1 and it gives zero. All four contributions have equal magnitude. The documented loss of a quiet contribution does not account for this residual.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: rooting and re-exponentiating intermediate sums amplifies rounding at cancellation
- confidence: sure

## A stationary packed motion replaces a multilayer stack with one averaged layer
- where: src/values/color/stacked-modes.ts:145 (prepareStackMotion)
- scenario: Extend the packed ordered spring setup in test/engine/fold/vec-members.test.ts to vec([color(difference({ layers: 2 })), sum()]). Merge two opaque white contributions for the color member and give a tween that same packed value at both ends with the scalar held at zero. The original stack inverts a black backdrop twice and gives black. The tween immediately emits one averaged white layer instead, inverting black to white, and still does so when it settles. A motion between identical values should hold both layers, as exact ordered keys do.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/spaces.ts, src/values/motion/motions.ts
- size: design
- cause: packed motion preparation overwrites authored stack endpoints with solver colors
- confidence: sure

## Files read

src/values/color/blend-modes.ts  
src/values/color/extremes.ts  
src/values/color/stacked-modes.ts

<!-- done: 4 findings, files read: 3 -->
