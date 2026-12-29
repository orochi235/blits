## A nearly neutral ink key can send the GPU through a different hue
- where: src/gpu/wgsl/lch.ts:41 (blits_lerp_lch)
- scenario: Interpolate ink(overlay()) keys from [0.6, 0.000099999999, 0, 1] to [0.6, 0, 0.1, 1]. The CPU sees the first key below GRAY and uses the second key's hue throughout. The first key's chroma rounds to the same f32 as GRAY, so the strict GPU comparison treats it as chromatic and gives the halfway color a hue around pi/4 instead of pi/2. The packed turn sign is zero and cannot restore the CPU's gray-end choice.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys-pack.ts, src/gpu/runners/keys.ts
- size: design
- cause: gray-end classification is recomputed from rounded stop values
- confidence: likely

## Rebasing a large stagger can give a shader the wrong lag even when that lag fits exactly
- where: src/gpu/wgsl/timing.ts:196 (blits_take)
- scenario: Use a 1 ms looping shaderPatch with named stagger delays of 16,777,217 and 16,777,218 ms and seek past both delays. The anchor is 16,777,217 and the second subject's offset is 1. The shader computes lag by adding 1 to the rounded anchor 16,777,216, which rounds back to 16,777,216. The intended lag of 16,777,218 is exactly representable, and a shader testing lag >= 16,777,218 takes the wrong branch for that subject.
- evidence: read
- severity: low
- fix: src/gpu/columns.ts, src/gpu/row-clock.ts, src/gpu/kernel.ts
- size: design
- cause: the delay anchor and relative offset are rounded before reconstructing lag
- confidence: sure

## Opposite headings can blend to the opposite side when unequal weights pack to a tie
- where: src/gpu/wgsl/channels.ts:153 (blits_role_turn)
- scenario: Cue two constant keys patches on an angle() channel in one role, holding 0 and 180 degrees at weights 0.49999999 and 0.50000001 respectively. The CPU resolves the opposite pair toward the heavier heading and folds about +90 degrees. Both weights pack to 0.5, so the GPU takes its tie branch and folds -90 degrees every frame the pair is held. The eligibility check permits these exact stop angles because it tests only a tie and two widely separated weight ratios.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts, src/gpu/eligible.ts
- size: design
- cause: the antipodal weight comparison loses the ordering in f32
- confidence: sure

## Files read
src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts
<!-- done: 3 findings, files read: 6 -->
