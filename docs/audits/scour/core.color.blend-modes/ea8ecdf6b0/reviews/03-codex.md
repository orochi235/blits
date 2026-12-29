## Interpolating identical additive keys can turn white channels off in a following hard mix
- where: src/values/color/blend-modes.ts:231 (additiveLayer)
- scenario: Make a pose with `color(add()).merge(oklab(0xffffff), oklab(0xff0000))` and use it at both stops of an additive color keyframe. Lay the sampled pose over black with an opaque black `color(hardMix())` layer above it using `layHex`. At either stop the additive pose is linear RGB [2, 1, 1], which clamps to white and stays white through hard mix. At the midpoint the OKLab round trip repacks green and blue as approximately 0.999999975 and 0.999999705. Hard mix turns both channels off and produces red even though the keys are identical.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: lossy OKLab round trip for an unchanged additive layer
- confidence: sure

## Files read
src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 1 findings, files read: 3 -->
