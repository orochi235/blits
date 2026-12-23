## A bounded glide loses early travel accuracy when the coast subtracts a rounded exponential from one
- where: src/gpu/wgsl/closed.ts:110 (blits_closed_bound)
- scenario: Start a bounded glide at 0 px toward a hard edge at 1000 px, at 1000 px/s with a 60 s friction time constant. Sample 1 ms after release, while the coast is still well inside the edge. Rounding the exponential to f32 and subtracting it from one gives about 1.00134 px on the GPU, versus about 0.99999 px on the CPU. The time is exactly representable in the row's milliseconds and there is no jump at this sample.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/closed.ts
- size: function
- cause: cancellation in the f32 coast's 1 - exp(-dt / tau)
- confidence: sure

## A flat Bézier can invert the wrong progress even when its input is exactly representable
- where: src/gpu/wgsl/easing.ts:37 (blits_bezier)
- scenario: Use cubic-bezier(1, 1/3, 0, 2/3) for a unit transition and sample progress 0.4999999403953552, exactly representable in f32. With separate f32 rounding at each operation, the WGSL solver returns about 0.49670, below even the CPU value at the preceding f32 progress (about 0.49718). The existing ruling covers rounding the input progress and then solving it accurately. Here progress arrives exact and the rounded polynomial evaluations move the inverse beyond either adjacent f32 input.
- evidence: read
- severity: low
- fix: src/gpu/wgsl/easing.ts
- size: function
- cause: cancellation in Horner evaluation of the nearly flat x polynomial
- confidence: sure

## Files read

src/gpu/wgsl/authored.ts
src/gpu/wgsl/closed.ts
src/gpu/wgsl/directives.ts
src/gpu/wgsl/easing.ts
src/gpu/wgsl/source.ts

<!-- done: 2 findings, files read: 5 -->
