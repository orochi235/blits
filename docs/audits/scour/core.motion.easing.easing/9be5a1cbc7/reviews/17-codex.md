## A sampled remap can discard a peak that it directly observed
- where: src/values/motion/easing/stretches.ts:127 (sampled)
- scenario: Use a callback for a brief triangular scrub excursion, `u => Math.max(0, 1 - 8192 * Math.abs(u - 0.5))`, with a 1000 ms pass and source window [0, 1000]. The scan reads source 1000 at 500 ms and source 0 on either side. The first two ternary iterations compare two zero readings and trim away the sampled peak. The refinement replaces that peak with zero, so the host gets a flat stretch and misses every source mark crossed by the excursion. The documented sampling limit concerns excursions that no sample sees.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: turn refinement discards the best known sample
- confidence: sure

## A sampled remap assigns the end of a hold to the next stretch
- where: src/values/motion/easing/stretches.ts:142 (turnOf)
- scenario: Use `u => Math.min(1, 4 * u, 4 * (1 - u))` over a 1000 ms pass. The source holds at its peak from 250 through 750 ms. Once the scan sees the decline, the turn search brackets the end of the hold between 748.046875 and 751.953125 ms. Equal readings on the hold shrink the right side of that bracket, so the falling stretch starts at about 748.047 ms. The behavior decision in docs/decisions.md assigns the whole hold to the preceding stretch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: equal extrema are resolved toward the earlier time
- confidence: sure

## A quadratic release from a hold reports negative child speed before it moves
- where: src/values/motion/easing/easing.ts:209 (sideSlope)
- scenario: Give an owner a [0, 1000] window, a 1000 ms pass and the monotone curve `u => 4 * Math.max(0, u - 0.5) ** 2`. At 499.95 ms its children are still on the initial hold. The first half of the derivative probe is flat and the second crosses into the quadratic release. The agreement tolerance accepts those halves and extrapolates a slope of about -0.0001. The owner reports backward child speed and `childStands` reports movement where the clock still reads zero.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: slope tolerance accepts a probe across a hold boundary
- confidence: sure

## A callback's instantaneous jump becomes a descent lasting a quarter of the pass
- where: src/values/motion/easing/stretches.ts:129 (sampled)
- scenario: Use `u => u < 0.5 ? Math.min(1, 4 * u) : Math.max(0, 4 * u - 3)` with a 1000 ms pass and source window [0, 1000]. The source holds at 1000 until it jumps to 0 at 500 ms, then holds at 0 until 750 ms. The scan sees the jump, but records its low side as the turning point only when the climb resumes. The reported downward stretch spans roughly 496 to 748 ms. A host crossing marks from these stretches cannot place all marks of the jump at 500 ms as it can for an equivalent packed linear easing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: jump samples are processed as continuous runs between extrema
- confidence: sure

A broad reference search accidentally surfaced older audit entries. The findings above were traced from the current code.

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 4 findings, files read: 4 -->
