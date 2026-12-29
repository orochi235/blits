## A norm channel can lose a contribution when two stronger voices cancel
- where: src/gpu/wgsl/channels.ts:251 (EXTREMES.norm)
- scenario: Cue three full-weight constant keys voices in order on `norm({ power: 7 })`, with contributions 1, 0.0625 and -1. This power is already exercised by the GPU twin tests. In the shader the first two fold to exactly 1 because 1 + 0.0625^7 rounds to 1 in f32. The third then cancels the entire pose to 0. The CPU returns about 0.0625, the expected signed norm after +1 and -1 cancel.
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts, src/gpu/eligible.ts
- size: design
- cause: rounding the partial norm before stronger signed contributions cancel
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 1 findings, files read: 6 -->
