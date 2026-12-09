## A keyed track can use the shader’s stock interpolation even when the mix supplies a custom lerp
- where: src/gpu/runners/keys-pack.ts:28 (sameLerp)
- scenario: Create a `sum()` channel, set its `lerp` to `(a, b, u) => u < 0.5 ? a : b`, and use it in a mix with an unqualified `keys` patch from 0 to 100. At quarter progress the CPU uses the channel’s lerp and returns 0. `sameLerp` accepts the missing track override and the GPU emits `mix`, returning 25. An explicit override equal to the mix’s custom lerp also passes the identity check.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: function identity is treated as proof that the WGSL implements the function
- confidence: sure

## A slow square wave can switch a millisecond early on the GPU
- where: src/gpu/runners/wave.ts:20 (runnerFor)
- scenario: Use a 100,000 ms square wave with `cycles: 0.001`, `phase: 0.4995`, and depth 1 as a binary gate. At 49,999 ms the CPU cycle position is 0.49999999 and returns +1. In the shader the packed start is approximately 0.4995000064 and the fractional cycle advance is approximately 0.0004999900. Their sum rounds to 0.5 and returns −1. Sampling the CPU one f32 step on either side of the supplied playback phase still returns +1, outside the one-step agreement documented in `site/src/pages/engine.mdx`.
- evidence: read
- severity: medium
- size: design
- cause: the shader chooses a discontinuous branch after rounding the cycle count and start
- confidence: sure

## A mix retains a new motion runner for every tween curve length it has seen
- where: src/gpu/runners/motion.ts:27 (motionRunner)
- scenario: A timeline editor keeps one mix while previewing tweens on the same channel with piecewise-linear easings. Replacing a preview tween after each inserted point creates a different packed length and therefore a fresh runner key. Removing the preview voices and releasing their patches leaves every runner in the mix’s channel-lookup cache. The count can keep growing with the number of points ever previewed.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts
- size: design
- cause: the second anchor time is stored after the variable-length curve and its offset is embedded in the shader
- confidence: sure

## Near-critical springs can jump at release even when their packed roots are distinct
- where: src/gpu/runners/motion.ts:73 (motionPack)
- scenario: A caller deriving damping for a critically damped spring can land a few double-precision steps above critical, the same case exercised by `test/gpu/motion.gpu.ts`. With stiffness 100, mass 1, damping 20.00000000000003, `from: 0`, and `to: 100`, the packed roots are about −9.999999046 and −10.000000954. The equality guard passes, but at release the shader evaluates coefficients that round to −524288032 and 524287936. They sum to −96 and give position 4 after adding the goal. The CPU returns the release position 0.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: an equality check misses ill-conditioned subtraction of almost equal roots
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 4 findings, files read: 4 -->
