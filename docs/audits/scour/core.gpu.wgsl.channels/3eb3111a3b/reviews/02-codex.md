## GPU OKLCH travel holds the starting chroma when fading to transparency
- where: src/gpu/wgsl/lch.ts:37 (blits_lerp_lch)
- scenario: Play an ordered ink keyframe track from a saturated red at full coverage to [0, 0, 0, 0]. Halfway through, the GPU retains the starting unpremultiplied chroma. The CPU's lchPair borrows the starting lightness and hue for that end but keeps the transparent destination's chroma at zero, so the midpoint has half the starting chroma.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/lch.ts
- size: line
- cause: destination chroma recomputed from borrowed coordinates
- confidence: sure

## Ordered color roles interpolate tagged layers as negative coverage
- where: src/gpu/wgsl/channels.ts:74 (roleLerpWgsl)
- scenario: On color(overlay()), put two equal-weight shaderPatch voices in one role. Have the first emit a reusable additive red pose [1, 0, 0, -3], a representation used in test/gpu/color.gpu.ts, and the second emit oklab(0x0000ff) at full coverage. The CPU converts the tagged pose to a fully covered color before blending, then lays the result. The GPU averages -3 and 1 as coverage and blits_store_layer discards the resulting layer. With only the tagged voice, the GPU's ordered fold recognizes the tag and draws it.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: function
- cause: ordered role interpolation skips normalization of folded free colors
- confidence: sure

## Table calls reject a comparison against a texture-prefixed variable
- where: src/gpu/wgsl/source.ts:44 (callArgs)
- scenario: In a shaderPatch with a grid table, write let texture_mask = phase; out.v = table_grid(select(0, 1, texture_mask < 0.5), 0);. The valid WGSL comparison becomes an unclosed template in the argument parser because texture_mask matches texture_\w+. Binding throws that the table call has no closing parenthesis.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/source.ts
- size: function
- cause: template recognition by preceding identifier alone
- confidence: sure

## Shader helpers reject reads from their own params argument
- where: src/gpu/wgsl/shader-bindings.ts:53 (shaderBindings)
- scenario: Declare a per-voice gain parameter and an authored helper using struct Settings { gain: f32 } and fn apply(params: Settings) -> f32 { return params.gain; }. Call it from the shader body as apply(Settings(params.gain)), passing the per-voice value from the body as documented. shaderPatch throws that params.gain is readable only in the body even though the helper only reads its explicitly passed argument.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/shader-bindings.ts
- size: function
- cause: helper validation matches spelling without resolving local bindings
- confidence: sure

## Hard Mix can turn an exact complementary blend from white to black
- where: src/gpu/wgsl/over.ts:85 (blits_axis)
- scenario: In a host shader using OVER_WGSL, lay a full-opacity 0.9 linear channel over a 0.1 channel with Hard Mix. The CPU mode's b + s >= 1 gives white for these complementary values, as does addition of their f32 values rounded to f32. The shader instead compares 0.1f against 1.0f - 0.9f, approximately 0.100000024, and returns black.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/over.ts
- size: line
- cause: threshold rearranged to a separately rounded subtraction
- confidence: sure

## Staggered GPU timing can skip to the next pass at an ordinary decimal seam
- where: src/gpu/wgsl/timing.ts:137 (blits_take)
- scenario: Adapt the phase-and-pass shader in test/gpu/stagger.gpu.ts to loop every 11.1 ms with a named subject delayed by 22.2 ms. At mix time 33.3 ms, the CPU's 33.3 - 22.2 is 11.099999999999998, just below 11.1, so it reports pass 0 near phase 1. On the GPU the packed delay is exactly twice the packed duration, and the rebased subtraction lands on a pass seam. The GPU reports pass 1 at phase 0, visibly jumping a shader or keyframe that reads differently at either end.
- evidence: read
- severity: low
- fix: src/gpu/row-clock.ts, src/gpu/timings.ts
- size: design
- cause: independently rounded stagger and clock offsets lose the side of a pass boundary
- confidence: likely

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/shader-bindings.ts
src/gpu/wgsl/source.ts
src/gpu/wgsl/timing.ts

<!-- done: 6 findings, files read: 8 -->
