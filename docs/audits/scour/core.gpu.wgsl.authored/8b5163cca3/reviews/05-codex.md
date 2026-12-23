## Critical springs lose early displacement when the goal is far from the release point
- where: src/gpu/wgsl/closed.ts:186 (sprung)
- scenario: Sample a critically damped spring with angular frequency 10 rad/s, released from rest at 0 toward 10000, at 1 ms. The CPU position is about 0.496679. The GPU stores a position relative to the goal near -9999.503, then adds 10000. At that magnitude the resulting positions are spaced by 0.0009765625. Even the nearest, 0.4970703125, misses the documented agreement tolerance of about 0.0000597. This affects early reads of springs covering ordinary scene distances.
- evidence: read
- severity: medium
- size: function
- cause: cancellation when reconstructing position from the goal-relative f32 distance
- confidence: sure

## A bounded glide can settle an unrelated axis before it reaches a hard edge
- where: src/gpu/wgsl/closed.ts:104 (blits_closed_bound)
- scenario: Use the two-axis hard-stop glide from test/gpu/motion.gpu.ts with from [99999.997, 50], upper bounds [100000, 100], velocity [200, 0.05], ms 1000, and settle 0.1. At release the first axis is still inside the edge and moving at 200 on the CPU, so the second axis remains at 50. The packed first origin and goal both become 100000. Even though the stored CROSS branch is correct, the shader computes left = 1 and treats the first axis as stopped at release. Both axes then pass the settle check, and the second axis jumps to its coast goal immediately. The difference on the second axis exceeds f32 rounding even though its own inputs are unchanged.
- evidence: read
- severity: medium
- fix: src/gpu/run-row.ts
- size: design
- cause: crossing time recomputed from separately rounded endpoints
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 2 findings, files read: 5 -->
