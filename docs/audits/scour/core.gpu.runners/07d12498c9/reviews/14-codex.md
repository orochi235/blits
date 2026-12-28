## The GPU can wrap a square wave more than one playback step early
- where: src/gpu/runners/wave.ts:27 (runnerFor)
- scenario: Play a square wave with cycles 0.25, initial phase 0.875 and depth 1. At playback phase 0.49999988079071045 the CPU cycle position is 0.9999999701976776 and returns −1. The shader adds two exactly representable f32 operands and rounds this midpoint to 1, wrapping to +1. Even the next higher f32 playback phase remains below the wrap on the CPU, and the initial-phase guard accepts 0.875.
- evidence: read
- severity: low
- fix:
- size: function
- cause: rounding the cycle offset sum before wrapping
- confidence: sure

## A delayed keyframe track loses progress precision during a short transition
- where: src/gpu/runners/keys.ts:11 (blits_keys_shift)
- scenario: Key a scalar sum channel from 0 to 100 over 1000 ms with delayBy returning 999 ms. At 999.01 ms the CPU has traveled 0.01 of the remaining millisecond and returns about 1. The shader rounds phase to about 0.9990100265 and rounds phase times duration to 999.010009765625 before subtracting 999, returning 1.0009765625. The continuous interpolation differs by about nine times the documented agreement tolerance at that value.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts
- size: function
- cause: cancellation after rounding the elapsed time before subtracting the track delay
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 2 findings, files read: 4 -->
