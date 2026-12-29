## A moving angle in a role can blend through the opposite side of the circle
- where: src/gpu/wgsl/channels.ts:147 (blits_role_turn)
- scenario: Give two equal-weight keys voices the same role on angle(). Hold one at 0° and animate the other linearly from 170° to 190° in 1000 ms. At 499.9999 ms the CPU sees 179.999998° and averages toward +90°. The GPU can round the moving value to 180°, wrap it to -180°, and take the exact-antipode cancellation branch, yielding -90°. The eligibility check compares authored stops only, so neither endpoint keeps this role off the GPU.
- evidence: read
- severity: medium
- fix: src/gpu/facing.ts, src/gpu/eligible.ts
- size: design
- cause: f32 angle quantization changes the role's antipode decision between authored stops
- confidence: sure

## The ordered compositing docs give the layer count as the final layer index
- where: src/gpu/wgsl/over.ts:72 (OVER_WGSL)
- scenario: Follow the documented layers `0..n` when writing a shader that reads adjacent stack poses from a storage buffer. A full one-layer difference stack has `n = 1`, so an inclusive loop reads a second layer from the next pose. For a following one-layer green overlay stack, that extra layer is `[-6, 1, 0, 1]`, which changes the rendered color. The layout stores a count, so valid indices are `0 <= k < n`, as in the GPU compositing tests.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/over.ts
- size: line
- cause: an ambiguous inclusive range uses the layer count as its upper endpoint
- confidence: sure

## Hard mix turns on early for an already representable pair below its threshold
- where: src/gpu/wgsl/over.ts:32 (AXES.hardMix)
- scenario: In the documented linear compositing workflow, lay a half-intensity gray over black at opacity `1 - 2 ** -24` in difference mode, then apply an opaque hard-mix layer with linear gray 0.5. The first result is exactly `0.5 - 2 ** -25` in both precisions. CPU hard mix leaves it black because the sum is below 1, but the shader's tolerance turns it white. The tolerance restores some complementary inputs rounded during packing, and it also changes this pair even though packing discarded no bits.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/over.ts
- size: design
- cause: the rounding allowance cannot distinguish exact subthreshold inputs from rounded complements
- confidence: sure

## Files read

src/gpu/wgsl/channels.ts
src/gpu/wgsl/lab.ts
src/gpu/wgsl/lch.ts
src/gpu/wgsl/literal.ts
src/gpu/wgsl/over.ts
src/gpu/wgsl/timing.ts

<!-- done: 3 findings, files read: 6 -->
