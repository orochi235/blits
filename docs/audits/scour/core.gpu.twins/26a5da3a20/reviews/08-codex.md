## A steep linear easing can pass the f32 check and give the wrong value near its zero crossing
- where: src/gpu/strays.ts:91 (lineStrays)
- scenario: Key a numeric sum channel from 0 to 1 over the full voice phase with `linear: [[-10000, 0.49], [10000, 0.51]]` on the segment. At progress 0.50000002 the CPU gives about 0.02 and the GPU receives 0.5 and gives 0. Both eligibility passes accept the endpoint bins because their CPU outputs have much larger magnitudes and therefore much wider relative tolerances. The channel should stay on the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/strays.ts
- size: function
- cause: endpoint sampling ignores where the relative tolerance is smallest
- confidence: sure

## A flat angle level before a doubled first easing point can stay on the wrong side of the half-turn cut
- where: src/gpu/turns.ts:62 (heldAngleStrays)
- scenario: Key an angle with a 360-degree turn from 170 to -170 using `linear: [[0.499999999, 0.5], [0, 0.5], [0, 1]]`. Between segment progress 0 and 0.5 the easing holds its first output, so the CPU angle is just below +180. The GPU packs that output to 0.5 and interpolates the offsets -10 and +10 to zero, producing -180 throughout the hold. The check skips the doubled first input and examines only the later plateau at output 0. The channel should stay on the CPU.
- evidence: read
- severity: medium
- fix: src/gpu/turns.ts
- size: function
- cause: flat extrapolation at doubled boundary points is omitted
- confidence: sure

## A saturated lone sample permanently passes a shader whose output disagrees
- where: src/gpu/twins.ts:299 (Twins.evidence)
- scenario: Use one shader on `sum({ bounds: [0, 1] })` returning 2 on the GPU and 3 in JS. At weight 1 the final clamp makes both sampled outputs 1 and the twin check completes. Lower the voice weight to 0.4 and advance through two phases. The GPU now gives 0.8 and the CPU gives 1, but the completed check skips both samples. A saturated output cannot establish agreement of the runner's whole value.
- evidence: read
- severity: medium
- fix: src/gpu/twins.ts, src/gpu/kernel.ts
- size: function
- cause: full weight is treated as proof the fold preserved the runner value
- confidence: sure

## An unreachable linear easing segment can keep a staggered fade off the GPU
- where: src/gpu/strays.ts:117 (pointsStray)
- scenario: Give a staggered fade-in the easing `linear: [[0, -0.500000001], [1, -0.5], [1, 0], [1, 1]]`. The two negative inputs pack together, so eligibility rejects their ramp. Both fade evaluators clamp progress to the reachable domain, where this easing gives 1 throughout. The unreachable ramp should not require CPU execution.
- evidence: read
- severity: low
- fix: src/gpu/strays.ts
- size: function
- cause: segment checks extend beyond reachable easing inputs
- confidence: sure

## Fresh bound patches can queue an unbounded number of twin readback buffers
- where: src/gpu/twins.ts:195 (compare)
- scenario: In development, rapidly cue fresh bindings of one shader with `shader.with(...)` and fold each one over a large registered subject list before earlier maps settle. Each binding has its own check, so the per-check pending flag still allows each fold to allocate a staging buffer the size of the entire output. Pending diagnostic memory grows with the number of folds submitted ahead of GPU completion. Twin sampling should defer when its readback capacity is full.
- evidence: read
- severity: low
- fix: src/gpu/twins.ts
- size: function
- cause: pending readbacks have no side-wide capacity limit
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/strays.ts
src/gpu/turns.ts
src/gpu/twins.ts

<!-- done: 5 findings, files read: 4 -->
