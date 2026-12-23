## The zero-axis roundoff floor makes Divide saturate a real dim channel
- where: src/values/color/oklab.ts:92 (clippedOf)
- scenario: Use `layHex` over black with a white Difference layer at weight `2.5e-7`, followed by an opaque Divide layer whose OKLab value represents linear RGB `[1, 5e-7, 0]` (a red with a small positive green component, as on a tween off pure red toward yellow). The first layer leaves linear green at `2.5e-7`. The second layer's green should divide it to about `0.5` (sRGB byte 188). The relative floor in `clippedOf` sends the positive green to zero, so Divide returns 1 instead (byte 255). The effect survives byte rounding because `layHex` keeps the intermediate base in linear light. This is the zero-axis floor on a positive divisor, independent of the intended white-axis tolerance for Hard Mix.
- evidence: read
- severity: low
- fix: src/values/color/stacked-modes.ts, src/gpu/wgsl/channels.ts
- size: design
- cause: zero-axis roundoff correction discards real positive divisors
- confidence: sure

## Files read

src/values/color/oklab.ts
src/values/color/stack-blends.ts

<!-- done: 1 findings, files read: 2 -->
