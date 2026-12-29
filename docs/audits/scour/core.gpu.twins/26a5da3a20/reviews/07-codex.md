## Held angle checks miss the constant tails of linear easing jumps
- where: src/gpu/turns.ts:65 (heldAngleStrays)
- scenario: Animate a degree angle from 170 to 190 with `{ linear: [[0.49999999, 0.25], [0.75, 0.25], 1] }`. Before quarter progress the duplicated input holds the first easing output, so the CPU stays at about +179.9999998°. The GPU packs that output to 0.5, reconstructs the midpoint at the cut, and holds −180° instead. The guard skips the duplicate-input pair and lets the segment run on the GPU.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: constant extrapolation before a duplicated first input is omitted from held-level checks
- confidence: sure

## Linear easing can pass the f32 check while exceeding tolerance at a zero crossing
- where: src/gpu/strays.ts:89 (lineStrays)
- scenario: Author `{ linear: [[-100, 0], [-100, a], [100, b], [100, 1]] }`, where `a = 0.5 + 0.4 * 2 ** -24` and `b = a + 1 / 512`. The central segment's endpoint bins pass with tolerances near 0.011. At phase `0.5 + 1 / 1024`, the GPU gives 0 and the CPU gives about −0.0024414, beyond the tolerance of about 0.00100024. The curve stays GPU-eligible although it exceeds the stated precision budget.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: endpoint checks overlook the lower tolerance where the exact line crosses zero
- confidence: sure

## An unreachable easing plateau can keep an angle key on the CPU
- where: src/gpu/turns.ts:65 (heldAngleStrays)
- scenario: Give a 170° to 190° key segment the easing `{ linear: [[0, 0], [0, 1], [0.49999999, 2, 3]] }`. The segment only evaluates the easing in the 0–1 input range and uses the final key value at the end. The check still examines the 200–300% plateau, where its output rounds to 0.5 and crosses the half-turn cut. This refuses GPU execution even though the offending plateau is never evaluated.
- evidence: read
- severity: low
- fix:
- size: function
- cause: plateau checks ignore the key segment's reachable easing domain
- confidence: sure

## Files read

src/gpu/facing.ts
src/gpu/strays.ts
src/gpu/turns.ts
src/gpu/twins.ts

<!-- done: 3 findings, files read: 4 -->
