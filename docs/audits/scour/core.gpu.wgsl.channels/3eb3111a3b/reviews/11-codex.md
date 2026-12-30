## A slowly interpolated angle flips sides early when folded at partial weight
- where: src/gpu/wgsl/channels.ts:175 (ruleOf)
- scenario: Cue a 1000 ms linear keys track on angle() from 179.875° to 180.125° at weight 0.5. At 499.99 ms the CPU interpolates to 179.9999975° and folds to about +90°. The GPU can represent both unwrapped segment stops exactly, but the interpolated f32 value rounds to 180°, so blits_short_way changes it to -180° before weighting and the subject points near -90°. The phase is about 0.00001 short of the crossing, over 100 f32 phase steps, so allowing a one-step timing difference at a jump does not cover this case.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys.ts, src/gpu/runners/keys-pack.ts
- size: design
- cause: angle interpolation drops the side of the half-turn before weighting
- confidence: sure

## Whole-color lightness comparisons can select the opposite hue for nearly equal-lightness colors
- where: src/gpu/wgsl/over.ts:43 (WHOLES)
- scenario: Lay opaque #7008fc over #0a776c with darkerColor. Their CPU OKLab lightnesses are about 0.5123956513 and 0.5123956691 respectively, so toHex takes the purple layer. With decoded linear RGB supplied to blits_lay, rounding the two blits_lab calculations to f32 can give both the same lightness (about 0.5123956203), making the strict comparison keep the teal base. The lighterColor comparison has the same issue with the base and layer reversed. The inputs are ordinary 8-bit colors held still, and the discrepancy changes the whole color.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/lab.ts
- size: design
- cause: whole-color selection compares separately rounded lightness values
- confidence: likely

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 2 findings, files read: 6 -->
