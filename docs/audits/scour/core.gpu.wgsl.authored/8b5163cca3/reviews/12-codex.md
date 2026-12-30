## Length-based settling can snap a spring at release
- where: src/gpu/wgsl/closed.ts:211 (solved)
- scenario: Release a two-axis spring from [0, 0] toward [1.00000002, 0] at zero velocity with settle: 1 and settleBy: 'length'. At release the CPU measures a distance greater than 1 and returns the origin. The packed displacement has length exactly 1, so the GPU snaps to the goal. The axis mode already keeps an equivalent release just outside the threshold via clearOf. The length-mode spring should also begin at the origin.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts
- size: function
- cause: release packing preserves the settle comparison only for axis mode
- confidence: sure

## Bézier inversion can erase early progress by solving from the far endpoint
- where: src/gpu/wgsl/easing.ts:38 (blits_bezier)
- scenario: Seek to 0.001 ms in a 10,000 ms tween from 0 to 10,000 with bezier: [0.2, 1, 1, 1]. At progress 1e-7, the shader picks c = 1 and subtracts near-unit terms in the residual. Evaluating the operations in f32 gives zero at the initial parameter 1e-7, so the shader returns a position near 0.003. The root is near 1.667e-7 and the CPU position is near 0.005. This is a continuous curve and the progress discrepancy spans many f32 time steps.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/easing.ts
- size: function
- cause: the residual's fixed center discards significant digits near the opposite endpoint
- confidence: likely

## A shader can read a subject field declared only by another patch
- where: src/gpu/wgsl/authored.ts:201 (boundMembers)
- scenario: Make a shader patch that declares fields: { x: 'f32' } and accidentally uses subject.y in its WGSL, with an otherwise valid JS at that reads the subject's y. Cue it alongside a second shader patch that declares y. The kernel's shared Subject type then makes the first shader's undeclared read compile. With the first shader alone, the same read fails compilation. The first shader's documented field set should give the same answer in both kernels.
- evidence: read
- severity: medium
- fix: src/gpu/shader-patch.ts, src/gpu/kernel.ts
- size: design
- cause: member binding uses the union of runner fields in place of the patch's declarations
- confidence: sure

## Large tables can lose their final texel at an exact integer coordinate
- where: src/gpu/wgsl/authored.ts:268 (tableHelper)
- scenario: Use a one-row lookup table of width 16,777,217, such as a flattened 16-megatexel map with an extra sentinel entry, on a device that can bind its roughly 64 MiB of floats. Put 1 in the final entry and read it with x = 16,777,216 as an i32 and y = 0. The CPU returns 1. The generated WGSL compares that exactly representable coordinate against f32(width), which rounds down to the same number, and returns 0.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/authored.ts
- size: function
- cause: integer table dimensions are rounded to f32 before the bounds check
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/members.ts
src/gpu/wgsl/source.ts

<!-- done: 4 findings, files read: 6 -->
