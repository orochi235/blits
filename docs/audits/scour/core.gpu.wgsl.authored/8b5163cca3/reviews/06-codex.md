## Integer lookup coordinates can select an adjacent table cell
- where: src/gpu/wgsl/authored.ts:241 (boundBody)
- scenario: A shader backs a 16,777,218-by-1 row with distinct values in its last two cells and reads it with the documented i32 coordinate via table_samples(16777217i, 0i). On a device that can bind the roughly 64 MiB table, the rewrite converts x to 16,777,216 as f32 and reads the preceding cell. The JS at callback reads cell 16,777,217.
- evidence: read
- severity: low
- fix:
- size: design
- cause: integer indices are converted to f32 before indexing
- confidence: sure

## Critical springs lose small displacements at the start of long moves
- where: src/gpu/wgsl/closed.ts:186 (sprung)
- scenario: Release a scalar spring with mass 1, stiffness 100 and damping 20 at 0 with zero speed toward 10,000. At 1 ms, the CPU position is about 0.496679. The GPU adds the goal to a distance of nearly -10,000 computed in f32, and ordinary separate f32 operations return 0.4970703125. Even the nearest multiple of the resulting 0.0009765625 grid misses the documented agreement tolerance. A spring moving across a large scene can show this error in coordinates near its origin.
- evidence: read
- severity: low
- fix:
- size: function
- cause: cancellation when reconstructing position from distance to goal
- confidence: sure

## Rounding during Bézier inversion can move the sample more than one f32 progress step
- where: src/gpu/wgsl/easing.ts:35 (blits_bezier)
- scenario: Ease a 0-to-1 tween with cubic Bézier control points (1, 0) and (0, 1) at the exactly representable progress 0.4999999403953552. With separate f32 operations, the rounded x polynomial drives the solve to a parameter near 0.49670 and returns about 0.49505. The CPU curve returns about 0.49631 and even at the preceding f32 progress returns about 0.49577. The error exceeds the documented tolerance at all three progress points. The earlier ruling covers rounding of input progress. Here progress is already exactly representable and rounding during polynomial evaluation changes the root beyond that allowance.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cancellation evaluating the nearly flat x polynomial
- confidence: sure

## Distinct linear easing stops can distort a short continuous ramp on the GPU
- where: src/gpu/wgsl/easing.ts:71 (blits_ease_points)
- scenario: Use linear points [[0, 0], [0, 0.5], [1, 0.50001], [1, 1]] for a short continuous fade within a longer tween. At the exactly representable progress 0.5000050067901611, the CPU returns about 0.500679 while the GPU returns 0.5, outside the agreement tolerance. Both endpoints survive packing as distinct points and the easing has no jump, so neither the collapsed-breakpoint guard nor the documented jump allowance applies.
- evidence: read
- severity: low
- fix: src/gpu/runner.ts
- size: function
- cause: separately rounded breakpoints change the slope of the interval
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 4 findings, files read: 5 -->
