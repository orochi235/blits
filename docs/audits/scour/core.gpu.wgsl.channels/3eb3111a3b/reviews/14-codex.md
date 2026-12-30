## Hue-traveling GPU keys keep full chroma on the way to transparency
- where: src/gpu/wgsl/lch.ts:38 (blits_lerp_lch)
- scenario: On an `ink(screen())` channel, animate from `oklab(0x0000ff)` to `[0, 0, 0, 0]`, the documented premultiplied color at zero coverage. Halfway through, CPU `lchPair` borrows the blue endpoint's lightness and hue but sets the transparent destination's chroma to zero, so the chroma has fallen by half. The GPU calculates the destination chroma from the borrowed blue axes and keeps it at full chroma. The layer's RGB differs even though both paths agree on opacity.
- evidence: read
- severity: medium
- size: line
- cause: destination chroma computed from borrowed hue axes
- confidence: sure

## Hard mix turns on at a sum strictly below the threshold
- where: src/gpu/wgsl/over.ts:32 (AXES.hardMix)
- scenario: Use the documented `blits_lay` helper for an opaque gray hard-mix layer of linear intensity `0.4999999701976776` over a linear gray base of `0.5`, as a threshold ramp passes the last f32 step before its midpoint. Both inputs are exactly representable on the GPU. Their sum is below 1, so CPU hard mix returns black, while the shader's threshold allowance returns white in all three channels even before the sum reaches 1.
- evidence: read
- severity: low
- size: design
- cause: unconditional tolerance at a discontinuous threshold
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 2 findings, files read: 6 -->
