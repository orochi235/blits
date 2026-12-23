## Refolding a summed ink pose loses its displayed chroma
- where: src/values/color/blend-modes.ts:191 (inkColor)
- scenario: Fold opaque red and blue with equal weights in ink(), then reuse the resulting pose as a layer in color(add()) or as a key in ink(overlay()). The conversion uses the averaged a and b coordinates and discards the separately averaged chroma. The reused layer is duller than the original ink pose rendered by toHex, which restores the averaged chroma at the resultant hue.
- evidence: read
- severity: medium
- fix: src/values/color/color.ts
- size: function
- cause: dropping the folded ink chroma axis
- confidence: sure

## An additive interpolation changes a stop's intensity based on the other stop
- where: src/values/color/blend-modes.ts:251 (blending)
- scenario: Use a straight OKLab color tween from black to white with easing that overshoots to 1.1, producing the valid contribution [1.1, 0, 0, 1]. Folding that contribution into color(add()) at weight 0.5 gives 0.5 linear light per axis because the incoming color is clipped before weighting. Interpolate from the same contribution to an additive pose made from two white layers and sample at u = 0. Folding that sample at weight 0.5 gives about 0.666 per axis. Even at the starting stop the other stop's headroom changes the output, because it switches the starting color to unclipped additive packing.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: additive headroom packing bypasses contribution clipping at the opposite endpoint
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stack-rules.ts
src/values/color/stacked-modes.ts

<!-- done: 2 findings, files read: 4 -->
