## The underdamped turn iterator can return the current turn forever
- where: src/values/motion/laws/turns.ts:53 (turnsOf)
- scenario: Solve `{ from: [2, 0], to: [0, 0], stiffness: 100, damping: 0.1, settle: 0.5 }`. At the 74th half-period boundary (about 23248.076 ms), dividing the time by the cycle rounds below 74. The iterator uses cycle 73 and returns the same boundary from its fallback. The turn search spends its budget rereading that time, then switches to exponentially growing steps. It steps past the sample at 27960.524 ms where displacement is already below 0.5 and velocity is approximately zero, and brackets its eventual landing after 56014 ms. The run should already be landed at 27960.524 ms.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cycle fallback can return a time equal to its input
- confidence: sure

## The turn-search budget can delay landing by hours for a lightly damped spring
- where: src/values/motion/laws/solve.ts:184 (landing)
- scenario: Solve `{ from: [2, 0, 0, 0], to: [0, 0, 0, 0], velocity: [1, 0, 0, 0], stiffness: 10000, damping: 0.001, settle: 1 }`. The idle axes count toward the energy bound, which supplies no jump here. The turn budget runs out before the moving axis can settle. The exponential fallback skips a valid sample at about 1386322 ms, where displacement is about 0.999999 and speed is nearly zero. Its first still sample is about 17544265 ms, with the preceding sample already past 9155000 ms, so bisection cannot recover the first landing.
- evidence: read
- severity: low
- fix:
- size: design
- cause: work-budget fallback samples across multiple nonmonotone settling windows
- confidence: sure

## Files read

src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/turns.ts

<!-- done: 2 findings, files read: 3 -->
