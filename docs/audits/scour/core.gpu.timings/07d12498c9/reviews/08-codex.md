## Rounded weights can change the result for held opposite angles that pass eligibility
- where: src/gpu/facing.ts:44 (anglesPart)
- scenario: Cue two held angle() keys patches at 0° and 180° in one role, with weights 0.5 and 0.50000001 respectively. CPU meanTurn resolves toward the heavier 180° member and returns about +90°. Both weights pack to 0.5, so the GPU takes the equal-weight cancellation branch and returns -90°. All three synthetic weight pairs pass, so the held stops remain GPU eligible.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: representative weights omit ties introduced by f32 packing
- confidence: sure

## Packing can move a linear easing jump across a sampled phase without detection
- where: src/gpu/strays.ts:46 (pointsStray)
- scenario: Use a keys segment with ease { linear: [0, [0, 0.7], [1, 0.7], 1] } and sample it at phase 0.69999999. The CPU is still on the zero plateau. The packed phase and the packed jump location are both 0.699999988079071, so the GPU takes the one plateau. The comparison skips the duplicated input, and both flat segments individually pass. This admits a packed curve whose error exceeds the eligibility tolerance.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: duplicate inputs bypass jump-location checks
- confidence: sure

## An exactly packable Bézier can amplify phase rounding beyond the GPU tolerance
- where: src/gpu/strays.ts:19 (bezierStrays)
- scenario: Ease a numeric keys segment from 0 to 1 with { bezier: [1, 0, 0, 1] }. At phase 0.49999999, x(t) = 0.5 + 4(t - 0.5)^3, so the CPU output is about 0.497964. The GPU phase rounds to 0.5 and the shader returns 0.5. That exceeds the twin tolerance, but eligibility returns false for straying as soon as it sees that the four control coordinates pack exactly.
- evidence: read
- severity: low
- fix:
- size: function
- cause: comparison omits input rounding near a stationary x
- confidence: sure

## Abandoned history branches retain staged timing buffers
- where: src/gpu/timings.ts:308 (pruneSent)
- scenario: Register 32,768 subjects and cue a named stagger in that order with a few repeated delays so stage allocates a dedicated codes buffer. Seek back before the cue and make a new host call that branches the tape. The abandoned voice remains parked with state pending even after its handle becomes over. With no active block to compare levels against, pruneSent keeps its buffer. Repeating the cue and branch accumulates buffers and strongly held voices until registration changes or the side closes.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: buffer lifetime checks the raw done state instead of the lifecycle phase
- confidence: sure

## A paused mix cannot confirm a persistent twin mismatch
- where: src/gpu/twins.ts:178 (Twins.before)
- scenario: Pause a GPU mix at a phase where a shader and its JS implementation disagree, before the first check at that phase. After the first readback records the mismatch, update a positive handle weight and fold again at the same mix time. Even a sequence of distinct paused frames and fresh folds can never confirm the mismatch, because failedAt equals now throughout. A persistent discrepancy across fresh paused folds should still produce a diagnostic.
- evidence: read
- severity: low
- fix:
- size: function
- cause: mix timestamp used as fold identity
- confidence: sure

## An aggregate twin mismatch can retire checks for correct runners
- where: src/gpu/twins.ts:118 (compare)
- scenario: Run two distinct shader runners writing the same sum channel, each with positive weight. One returns 2 on GPU and 1 in JS, while the other correctly returns 1 on both. The folded channel differs on two sampled frames, so compare emits the same runner-disagreement message for both checks and marks both complete. A later independent mismatch from the second runner is then skipped, even though the first comparison only established a folded-channel mismatch.
- evidence: read
- severity: low
- fix:
- size: design
- cause: aggregate channel result treated as evidence against each contributor
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/levels.ts
src/gpu/origins.ts
src/gpu/strays.ts
src/gpu/timings.ts
src/gpu/twins.ts

<!-- done: 6 findings, files read: 6 -->
