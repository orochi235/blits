## Closely spaced keyframes can change the slope of a GPU transition
- where: src/gpu/runners/keys-pack.ts:112 (keysPack)
- scenario: On a sum channel, key a linear change from 0 to 100 between phases 0.9 and 0.9001 of a 1,000 ms patch, a 0.1 ms transition. At 900.025 ms the CPU reads 25. The packed endpoints stay distinct, so the GPU accepts them and divides their rounded differences in keys.ts, producing about 25.0298. This exceeds the documented agreement tolerance for a continuous segment.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys.ts
- size: design
- cause: independently rounded segment endpoints and phase
- confidence: sure

## A track delayed until the last millisecond can start at the wrong value on the GPU
- where: src/gpu/runners/keys.ts:11 (blits_keys_shift)
- scenario: Key a linear scalar ramp from 0 to 100 over 1,000 ms with delayBy returning 999 ms. Sample at 999.001 ms. The CPU track is 0.001 into its remaining millisecond and contributes 0.1. With the packed voice phase, the GPU computes about 0.10376 with separate multiply and subtract, or 0.10262 with a fused operation. Both exceed the documented continuous-value tolerance because the delayed ramp amplifies the phase rounding.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts
- size: design
- cause: cancellation when shifting a rounded global phase
- confidence: sure

## A slowly moving angle can wrap a quarter of a pass early on the GPU
- where: src/gpu/runners/keys-pack.ts:128 (keysPack)
- scenario: Key an angle with a 360-degree turn from 179.99998° to 180.000001° at full weight. The CPU reaches the wrap at about 95.2% of the segment and still contributes +179.999996° at phase 0.75. The GPU packs the segment from 179.999984741° to exactly 180°. At phase 0.75 the interpolated value rounds to 180° and folds to −180°. The CPU is still on the positive side one f32 step in either direction.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys.ts
- size: design
- cause: rounded angular segment reaches the wrap before the authored segment
- confidence: sure

## GPU ink interpolation can give a nearly neutral stop the wrong hue
- where: src/gpu/runners/keys-pack.ts:138 (keysPack)
- scenario: Key an ink(overlay()) channel from premultiplied OKLab [0.6, 0.000099999999, 0, 1] to [0.6, 0, 0.1, 1]. The CPU treats the first stop as gray and takes the second stop's hue throughout the segment. In f32 the first stop's chroma rounds to the gray cutoff, so the shader instead interpolates from hue 0 to π/2 and uses π/4 halfway through. The packed direction is zero because the CPU computes no turn, and it cannot tell the shader to borrow the second hue.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys.ts, src/gpu/wgsl/lch.ts
- size: function
- cause: packed hue direction omits the gray-end decision
- confidence: sure

## A square wave can switch early by more than one f32 time step
- where: src/gpu/runners/wave.ts:27 (runnerFor)
- scenario: Cue a 1,000 ms square wave on a sum channel with cycles 0.1, initial phase 0.49, and depth 1. At 99.99995 ms the CPU cycle position is 0.499999995 and contributes +1. The GPU sum rounds to 0.5 and contributes −1. The prior ruling does not cover this sample: even the CPU at the next higher f32 time near 99.99996 ms still contributes +1. The initial-phase guard accepts the patch because 0.49 itself stays below the cut.
- evidence: read
- severity: low
- fix:
- size: design
- cause: adding rounded start and cycle advance before testing the discontinuity
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 5 findings, files read: 4 -->
