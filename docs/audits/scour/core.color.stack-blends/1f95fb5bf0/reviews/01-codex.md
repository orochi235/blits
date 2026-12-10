## A near-white hard-mix layer turns on a black channel before it reaches full intensity
- where: src/values/color/oklab.ts:90 (clippedOf)
- scenario: Cue an opaque layer in `color(hardMix())` over black and tween its OKLab color from `oklab(0xffffff)` to `oklab(0xfefefe)` with an ease-in. At 0.00001 of the interpolation, each linear RGB channel is about 0.99999991. Hard mix should already give black because each sum is below 1, but the layer conversion rounds all three channels up to 1 and the output stays white.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: design
- cause: unconditional near-white snap before a discontinuous blend
- confidence: sure

## Blue can leave a bright green flash in a vivid-light stack near the end of a fade
- where: src/values/color/oklab.ts:90 (clippedOf)
- scenario: In `color(vividLight())`, put a white layer at weight 0.999999 below an opaque `oklab(0x0000ff)` layer, over `0x00fe00`. The first layer leaves the green base just below 1. The blue layer's green channel should be exactly zero, so color burn should turn green off. The OKLab round trip leaves its green at about 7.5e-9, which the burn doubles before dividing. The green output is about 0.41 in linear light instead of zero.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: positive roundoff on a nominally zero layer channel
- confidence: likely

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts

<!-- done: 2 findings, files read: 2 -->
