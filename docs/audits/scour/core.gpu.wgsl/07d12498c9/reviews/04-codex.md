## A delayed subject can start on the last key instead of the first
- where: src/gpu/wgsl/timing.ts:55 (blits_clock)
- scenario: Cue a looping keys patch with duration `1000 / 60` ms and give one of its explicitly listed subjects a stagger of five frame durations. At raw voice time equal to that delay, the row is rebased to pass 5. The shader gets elapsed and start both equal to -83.33333587646484 and a duration of 16.66666603088379. The quotient floors to -6, leaving a remainder just below one duration. It reads phase near 1 and pass -1, while the CPU reads the subject's exact start at phase 0 and pass 0.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: exact start falls through to rebased f32 remainder calculation
- confidence: sure

## Coast settling derives speed from the rounded position and target
- where: src/gpu/wgsl/closed.ts:61 (blits_closed_coast)
- scenario: Release an unbounded glide on a world coordinate at 100000 with velocity 0.12 units/s, a 100 ms decay, and settle 0.1. The packed goal 100000.012 rounds to 100000.015625, so the shader starts its settle test at an inferred speed of 0.15625. After 25 ms it still evaluates the coast, while the CPU's actual speed is about 0.0935 and it has snapped to the goal. The bounded coast branch makes the same substitution at line 90.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: recomputing release velocity from a quantized displacement
- confidence: sure

## Ordered color roles skip the layer conversion between members
- where: src/gpu/wgsl/channels.ts:61 (roleLerpWgsl)
- scenario: Cue three equal-weight constant keys voices in one role on an `ink(overlay())` channel, with saturated red, blue, and green contributions. On the CPU the red-blue OKLCH midpoint becomes one clipped linear-sRGB layer in `stacking().lerp`. The third member interpolates from that clipped layer converted back to OKLab. The GPU retains the out-of-gamut red-blue midpoint as OKLab and interpolates from it directly, giving a different hue and chroma for the final layer.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: role interpolation carries an unconverted color across ordered blend members
- confidence: sure

## A 100-step easing can stay on the previous step at its exact boundary
- where: src/gpu/wgsl/easing.ts:71 (blits_ease)
- scenario: Use a 1000 ms non-staggered keys voice with a single 0-to-100 segment eased by `{ steps: 100, jump: 'end' }`. At 530 ms the CPU computes `floor(0.53 * 100) = 53`. The GPU packs 0.53 as 0.5299999713897705. The shader's product rounds to 52.999996185302734 and its floor gives 52. The shader leaves the value one step behind at the sampled boundary.
- evidence: read
- severity: low
- fix: src/gpu/table.ts, src/gpu/runners/keys.ts
- size: design
- cause: f32 rounding moves a discontinuous step across its boundary
- confidence: sure

## GPU angle keys can take the opposite half-turn from the CPU
- where: src/gpu/wgsl/channels.ts:149 (ruleOf)
- scenario: Animate an `angle()` key track from 350.2° to 170.2°. The CPU sees exactly -180° and takes the negative half-turn. The GPU packs those endpoints as 350.20001220703125 and 170.1999969482422, so their difference is -180.00001525878906 and `blits_short_way` wraps it to a positive turn. The halfway headings differ by 180°.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys-pack.ts, src/gpu/runners/keys.ts
- size: design
- cause: f32 endpoint packing changes the shortest-path decision at a half-turn
- confidence: sure

## Files read
src/gpu/wgsl/channels.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts
<!-- done: 5 findings, files read: 7 -->
