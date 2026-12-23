## GPU ink roles can take the opposite hue arc for nearly complementary colors
- where: src/gpu/wgsl/channels.ts:73 (roleLerpWgsl)
- scenario: Crossfade two equally weighted ink(screen()) role members with opaque OKLab values [0.65, 0.1, 0.1, 1] and [0.65, -0.1, -0.1 + 1e-10, 1]. The CPU takes the positive hue arc. Changing the last chromatic coordinate to -0.1 - 1e-10 makes the CPU take the negative arc. Both endpoints pack to the same f32 values in the two cases, and the GPU role supplies a hue sense of zero, so it follows the same arc in both. One midpoint is consequently about half a hue turn from the CPU result. The keyframe path carries a hue sense computed before packing.
- evidence: read
- severity: medium
- fix: src/gpu/eligible.ts
- size: design
- cause: no pre-rounding hue direction for role interpolation
- confidence: sure

## Ordered GPU layers skip the white snap for folded free colors
- where: src/gpu/wgsl/channels.ts:442 (blended)
- scenario: Feed an opaque hardMix stack a folded additive gray with RGB axes 0.9999995, as produced by folding white into color(add) at weight 0.9999995. The CPU converts the tagged pose to OKLab and applies clippedOf, which snaps the layer to white. The GPU takes its tagged fast path and stores the original sub-white value. Over black, hardMix then gives white on the CPU and black on the GPU.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: tagged stack input bypasses the layer's RGB edge snapping
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 2 findings, files read: 6 -->
