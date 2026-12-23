## A local named f32 breaks table calls after rewriting
- where: src/gpu/wgsl/authored.ts:242 (boundBody)
- scenario: A shader with a grid table writes `let f32 = 1i; out.x = table_grid(f32, 0i);`. An ordinary local can shadow a predeclared WGSL type, and both table coordinates are valid i32 values. The rewrite injects `f32(f32)` and `f32(0i)` in that local scope, so both casts resolve to the local integer and the shader fails to compile instead of reading cell (1, 0).
- evidence: read
- severity: medium
- fix: src/gpu/kernel.ts
- size: function
- cause: injected casts use a shadowable type name
- confidence: sure

## A coast can snap to its destination on the GPU at release while the CPU still shows its origin
- where: src/gpu/wgsl/closed.ts:174 (solved)
- scenario: Release an unbounded scalar glide from 0 with `ms: 1000`, `settle: 0.3`, and `velocity: 0.1 + 0.2`. At release the CPU sees a speed and remaining distance of 0.30000000000000004, both above settle, and outputs 0. The packed speed, goal, and settle all round to the same f32. Because the GPU treats equality as settled, it outputs about 0.3 immediately. Shifting the release-relative time one f32 step either way from zero leaves the CPU output at its origin.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts, src/gpu/runners/motion.ts
- size: design
- cause: settle predicate uses rounded distances and velocities
- confidence: sure

## Evaluating a flat Bézier's x polynomial can put the GPU outside both adjacent time samples
- where: src/gpu/wgsl/easing.ts:44 (blits_bezier)
- scenario: A tween from 0 to 1 with `bezier: [1, 1/3, 0, 2/3]` sampled at exactly representable progress 0.4999999403953552 produces about 0.496703 in the shader's f32 solve. The CPU values at the adjacent f32 progress samples are about 0.497183 and 0.498047, so even the nearer permitted sample differs by about 0.000480. Horner evaluation rounds x at each trial, and the flat slope amplifies that error during bisection. The earlier ruling assumes that the shader solves the rounded input accurately, but the input in this trace is already exactly representable.
- evidence: read
- severity: low
- fix: none
- size: function
- cause: cancellation in evaluating x near a flat midpoint
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 3 findings, files read: 5 -->
