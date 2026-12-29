## An unreachable ramp can force a linear easing onto the CPU
- where: src/gpu/strays.ts:113 (pointsStray)
- scenario: Use a linear easing with points `[0, 0], [1, 1], [1, 2], [0, 2.00000001]` in a GPU fade. Progress in 0..1 sees exactly the identity line in both precisions. The final two inputs both pack to 2, so the check compares the unreachable ramp between them against a packed jump and rejects the whole easing.
- evidence: read
- severity: low
- fix:
- size: function
- cause: easing segments are checked outside the input domain
- confidence: sure

## An extrapolated angle plateau can stay on the wrong side of the half-turn cut
- where: src/gpu/turns.ts:62 (heldAngleStrays)
- scenario: Key a degree angle from 170 to -170 with linear easing points `[0.499999999, 0.25], [0.499999999, 0.25], [1, 1]`. Below progress 0.25, the doubled first input extends the first output as a plateau. The CPU angle stays just below +180 while the packed easing gives 0.5 exactly and the GPU reconstructs -180. The check skips the doubled input and misses the held level, so a partial-weight fold can stay 180 degrees apart at weight 0.5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only explicit nonzero-width flat segments are checked
- confidence: sure

## Staggered twin checks can confirm a mismatch at the same GPU phase
- where: src/gpu/twins.ts:81 (placeOf)
- scenario: For a staggered 1000 ms shader with a 100 ms subject delay, sample that subject at voice elapsed times 500.00002 and 500.00003 ms in successive folds. The stagger kernel rounds both remainders to 500.000030517578125 before dividing by duration, giving phase 0.5000000596046448 both times. The twin check rounds the two CPU phases directly and records 0.5 and 0.5000000596046448. A matching CPU and WGSL step at phase 0.5000000596046448 therefore gives the same rounding disagreement twice, but the checker warns as though the runner had moved.
- evidence: read
- severity: low
- fix: src/gpu/side.ts, src/gpu/wgsl/timing.ts
- size: design
- cause: confirmation keys use a different phase calculation from the stagger kernel
- confidence: sure

## Pending twin readbacks can allocate a full output buffer every frame
- where: src/gpu/twins.ts:195 (compare), src/gpu/twins.ts:359 (after)
- scenario: In development, animate a large registered list and cue a fresh bound shader patch on each frame. With several frames queued behind a slow GPU, each patch gets a new check and each fold allocates and maps a staging buffer large enough for all subjects and outputs. A pending old check suppresses only its own patch's next read, so staging allocations and their samples build up with the GPU backlog. A bound on in-flight twin readbacks would let the checker skip overloaded frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only individual checks limit pending work
- confidence: sure

## Files read
src/gpu/facing.ts
src/gpu/strays.ts
src/gpu/turns.ts
src/gpu/twins.ts

<!-- done: 4 findings, files read: 4 -->
