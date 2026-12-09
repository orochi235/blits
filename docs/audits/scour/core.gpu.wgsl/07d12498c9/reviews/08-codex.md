## A fully weighted multiplier can turn a small nonzero factor into zero
- where: src/gpu/wgsl/channels.ts:80 (stock)
- scenario: A GPU keys voice at weight 1 writes a scale factor of 1e-8 to a `mul()` channel, as a scale approaches zero. In separate f32 operations the subtraction rounds to -1 and adding 1 gives zero. The CPU takes the factor directly at full weight and preserves the small positive scale.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts
- size: line
- cause: missing full-weight branch for the multiplier
- confidence: sure

## Ordered color roles skip clipping between successive member blends
- where: src/gpu/wgsl/channels.ts:65 (roleLerpWgsl)
- scenario: Put three equally weighted constant-color keys voices in one `ink(overlay())` role. If the first two are saturated colors whose short OKLCH midpoint is out of gamut, such as sRGB red and blue, the CPU clips that midpoint into a layer and converts the layer back into OKLab before mixing in the third color. The GPU keeps the unclipped midpoint as its role accumulator, so the third interpolation starts from a different lightness, chroma and hue and produces a different layer.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: the role accumulator bypasses the ordered channel's intermediate layer conversion
- confidence: sure

## Full ordered color stacks silently discard extra GPU layers
- where: src/gpu/wgsl/channels.ts:347 (blended)
- scenario: Let three visible voices reach a subject whose channel is `color(overlay({ layers: 2 }))`. Both engines keep the first two layers. On the CPU `push` warns once that the third was left off and explains how to raise the capacity. The GPU silently skips the third layer, so the same capacity mistake gives the author no diagnostic.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/channels.ts, src/gpu/kernel.ts
- size: design
- cause: stack overflow exits without a diagnostic path
- confidence: sure

## A GPU step easing can stay one step behind at an integer-millisecond boundary
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Play a 100 ms tween with `{ steps: 100 }` from 0 to 100 and sample at 53 ms. On the CPU `(53 / 100) * 100` is 53, so the new step is visible. GPU progress rounds to about 0.529999971, the product rounds below 53, and the floor still selects step 52.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/easing.ts, src/gpu/wgsl/closed.ts, src/gpu/wgsl/timing.ts, src/gpu/runners/keys.ts
- size: design
- cause: the step index is floored after rounding normalized progress
- confidence: sure

## A staggered subject can show the previous pass at an exact loop seam
- where: src/gpu/wgsl/timing.ts:60 (blits_clock)
- scenario: Loop a keys patch whose duration is `1000 / 120` ms and whose first and last stops differ. Give two registered subjects delays of 0 and 8000 ms and sample at 9000 ms. The delayed subject's CPU elapsed is exactly 1000 ms, the start of pass 120. The GPU row is anchored at 9000 ms and computes local elapsed -8000. With the rounded f32 duration, the shader chooses offset -961 and a phase just below 1, displaying the end of pass 119 instead of the start of pass 120.
- evidence: read
- severity: medium
- fix: src/gpu/row-clock.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: pass boundaries for delayed subjects are reconstructed from a rounded period
- confidence: sure

## A GPU spring can lose its starting value on its release frame
- where: src/gpu/wgsl/closed.ts:183 (closedWgsl)
- scenario: Cue a scalar spring from 1 to 100000000 and read it when it releases, using the same range as the GPU tween case in `test/gpu/motion.gpu.ts`. With an underdamped law and zero elapsed, the CPU gives 1. The GPU rounds the origin-minus-goal subtraction to -100000000 and then adds 100000000, giving 0 even though the packed origin is exactly representable. A release-frame read should preserve the origin while still applying the law's settle check.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: the stored release position is reconstructed from a rounded displacement at zero elapsed
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 6 findings, files read: 7 -->
