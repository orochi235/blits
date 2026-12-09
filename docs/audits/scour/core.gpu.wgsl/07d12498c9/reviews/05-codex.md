## Ordered color roles blend raw OKLab where the CPU blends clipped layers
- where: src/gpu/wgsl/channels.ts:60 (roleLerpWgsl)
- scenario: Cue two same-role `ink(overlay())` keys voices at equal weight. At the midpoint of an opaque red-to-blue segment, the first voice's OKLCH interpolation produces a purple with a negative linear green component. Let the second voice contribute opaque white. The CPU clips the purple layer and converts it back to OKLab before the role handoff. The GPU interpolates from the out-of-gamut purple in the handoff and clips only the final layer, changing the resulting color.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys.ts, src/gpu/kernel.ts
- size: design
- cause: layer materialization deferred across role interpolation
- confidence: sure

## Steps easing can advance a full step early on the GPU
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Play a 1,000 ms keys segment from 0 to 100 with `ease: { steps: 50 }` and sample 580 ms into it. On the CPU, `floor((580 / 1000) * 50)` is 28. The packed GPU phase times 50 rounds to 29 before the floor. The sampled value is 58 on the GPU and 56 on the CPU.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys.ts, src/gpu/row-clock.ts
- size: design
- cause: step index selected after narrowing progress
- confidence: sure

## Ordered blend stacks silently discard layers beyond their capacity on the GPU
- where: src/gpu/wgsl/channels.ts:310 (blended)
- scenario: Play three contributing voices through `color(overlay({ layers: 2 }))`, as in `test/gpu/color.gpu.ts`. Both engines leave the third layer out. The CPU issues the once-per-rule warning promised by the channel docs, while the GPU's capacity guard drops the layer without reporting it, leaving GPU users without the diagnostic that tells them to raise the layer limit.
- evidence: read
- severity: low
- fix: src/gpu/kernel.ts, src/gpu/engine.ts
- size: design
- cause: stack overflow discarded without a diagnostic
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 7 -->
