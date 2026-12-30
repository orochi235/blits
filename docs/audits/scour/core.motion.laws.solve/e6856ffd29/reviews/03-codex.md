## The turn search can get stuck on a half-period boundary and skip the first landing
- where: src/values/motion/laws/turns.ts:53 (turnsOf)
- scenario: Solve from [4.2] to [0] with stiffness 1, damping 0.1, and settle 1. At the seventh half-period (about 22018.689 ms), division by the half-period rounds below 7, so the fallback returns the same turn again. The search burns its turn budget there and starts doubling its steps. It jumps from 510 to 1022 ms past that turn, missing the first window, which includes the sample 800 ms past the turn (distance about 0.984 and speed about 0.963).
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rounded cycle index and unchecked fallback turn
- confidence: sure

## A lightly damped spring can exhaust the turn search long before its first landing
- where: src/values/motion/laws/solve.ts:242 (landsBetweenTurns)
- scenario: Solve from [1.2, 0] to [0, 0] with velocity [1, 0], stiffness 4900, damping 0.002, and settle 1. The idle axis makes the energy bound zero. The search spends its budget bisecting threshold entries on turns where the other threshold already fails, and stops searching by turns around 50 seconds. Both thresholds pass around 182.302 seconds, but the doubling fallback skips that window and reports a later landing.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: global turn-search budget falls back to sampling a nonmonotonic predicate
- confidence: sure

## Speed-settled solve options accept a spring that pulls toward its target
- where: src/values/motion/laws/solve.ts:25 (SolveSpringOptions)
- scenario: A caller changes a momentum coast into a spring by removing stiffness: 0 and leaves settleOn: 'speed'. The call still typechecks, then springLaw rejects the default positive stiffness. The speed-settled branch of the options should require explicit zero stiffness.
- evidence: read
- severity: low
- fix:
- size: design
- cause: option type does not encode the stiffness requirement
- confidence: sure

## Spring sampling silently drops axes when reusing a smaller output buffer
- where: src/values/motion/laws/solve.ts:117 (SpringRun.at)
- scenario: Reuse the Float64Array(1) position buffer from a one-axis run with solveSpring({ to: [3, 4] }).at(0, value, new Float64Array(2)). It returns true and writes position 3, silently discarding the second axis. The call should reject an output buffer that cannot hold the advertised number of axes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: output buffer lengths unchecked
- confidence: sure

## Files read

src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/turns.ts

<!-- done: 4 findings, files read: 3 -->
