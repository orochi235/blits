## A local named f32 breaks otherwise valid table calls
- where: src/gpu/wgsl/authored.ts:243 (boundBody)
- scenario: Declare a 1-by-1 table named a and write `let f32 = 0; out.v = table_a(f32, 0);`. The local supplies the integer x coordinate, as the table API permits. Lowering also inserts a call named `f32` in that same scope, producing `f32(f32)`. The callee now resolves to the local value and shader compilation fails instead of reading texel (0, 0).
- evidence: read
- severity: low
- size: function
- cause: generated casts can be shadowed by authored locals
- confidence: sure

## A glide loses measurable motion near zero just after release
- where: src/gpu/wgsl/closed.ts:186 (sprung)
- scenario: Run a numeric glide from -4 at velocity 4096 with `ms: 1000` and `settle: 0`, and sample it 1 ms after release. Its rest is 4092 and the CPU gives approximately 0.0939526825. The GPU reconstructs the position as `4092 - 4096 * exp(-0.001)`. Around this sample the f32 exponential has spacing 2^-24, so the reconstructed positions are spaced 0.000244140625 apart. The closest one, 0.093994140625, differs by about 0.00004146, beyond the documented agreement tolerance of about 0.0000194. The bounded glide's COAST branch carries the same distance calculation.
- evidence: read
- severity: medium
- size: function
- cause: reconstructing a small position from a rounded distance to a distant rest
- confidence: sure

## Rounding distinct linear easing inputs changes the slope of a continuous ramp
- where: src/gpu/wgsl/easing.ts:71 (blits_ease_points)
- scenario: Use `{ linear: [[-1, 0], [-1, 0.5], [1, 0.5001], [1, 1]] }` for a short transition between two holds. At the exactly representable progress `0.50006103515625` the CPU curve returns approximately 0.220703125. The packed ramp ends at approximately 0.500100016594, so the GPU instead returns approximately 0.220501, outside the documented tolerance. Both endpoints remain distinct, so the current packing check accepts the curve. This sample is inside a continuous ramp, with no jump or rounding of its sample time.
- evidence: read
- severity: low
- fix: src/gpu/runner.ts
- size: function
- cause: packing checks whether knots merge but misses harmful movement of distinct knots
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 3 findings, files read: 5 -->
