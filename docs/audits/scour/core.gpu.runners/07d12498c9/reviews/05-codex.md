## Packing a wave's start can advance a discontinuity by many phase steps
- where: src/gpu/runners/wave.ts:20 (runnerFor)
- scenario: Cue a 1,000 ms square wave on a sum channel with cycles 0.001, phase 0.4999, and depth 1. At 99.99 ms the CPU's cycle position is 0.49999999 and the value is +1. The packed start is about 0.4999000132, so the shader adds about 0.00009999 and takes the second half, returning -1. The CPU transition at 100 ms is over a thousand f32 steps of the voice phase away, beyond the documented one-step allowance. The initial-phase check accepts the patch.
- evidence: read
- severity: low
- fix:
- size: design
- cause: wave discontinuities evaluated after rounding the runtime phase and cycle arithmetic
- confidence: sure

## Keys accept a mix channel's overridden lerp and interpolate with the stock rule
- where: src/gpu/runners/keys-pack.ts:28 (sameLerp)
- scenario: Create a sum channel, assign its public lerp method to (a, b, u) => u < 1 ? a : b, then use it in the mix kit. Cue keys with values 0 and 10 and no authored lerpBy or kit. At the midpoint the CPU uses the mix channel's lerp and returns 0. The packer accepts the undefined track lerp even though codeFor marked the channel's lerp as non-stock, and the GPU runs mix(x, y, u), returning 5. Passing that same channel as the authored kit also bypasses the check through function identity.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stock lerp validation only applies to different authored and destination functions
- confidence: sure

## Packed angle interpolation can flip a weighted contribution before it reaches the half-turn
- where: src/gpu/runners/keys.ts:44 (track)
- scenario: Cue a 1,000 ms keys voice on angle() at weight 0.5, traveling from 179.99999° to 180.000007°. At phase 0.55 the CPU interpolates to about 179.99999935°, still on the positive side, and folds about +90°. The start packs to 179.99998474121094° and the unwrapped endpoint packs to 180°. At phase 0.55 the shader's f32 mix can round to 180°, which the fold wraps to -180° before weighting, giving -90°. The CPU crosses at about phase 0.588, so this is larger than a one-step change in sample time.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts
- size: design
- cause: rounding the interpolated angle discards which side of the cut should be weighted
- confidence: likely

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 3 findings, files read: 4 -->
