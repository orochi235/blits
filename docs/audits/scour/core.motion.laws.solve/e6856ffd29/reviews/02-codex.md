## An underdamped spring's turn iterator can return the current turn again
- where: src/values/motion/laws/turns.ts:53 (turnsOf)
- scenario: Solve from [1] to [0] with stiffness 1, damping 0.001 and settle 0.49972. At about 694292.063 ms the next cycle's turn at phase zero rounds to a time whose quotient by the cycle is slightly below the cycle index. The next lookup selects the previous cycle and returns 694292.063 ms again. The search spends the rest of its turn budget at that time and falls back to doubling steps. At 695077.57 ms both displacement and speed are within settle, but the fallback steps past the window and at() still reports motion.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/solve.ts
- size: function
- cause: rounded cycle index permits a nonadvancing turn
- confidence: sure

## A speed-settled coast can report motion after all its axes have stopped
- where: src/values/motion/laws/solve.ts:119 (solveSpring)
- scenario: Solve from [0] to [0] with velocity [1], stiffness 0, damping 1, settleOn 'speed' and settle Math.exp(-1). The coast reaches the speed cutoff at exactly 1000 ms. The per-axis sampler writes the rest position and zero velocity there, but the separate landing search bisects to an upper bound slightly above 1000 ms, so at(1000, value, velocity) returns false and landsIn(1000) stays positive.
- evidence: read
- severity: low
- fix:
- size: function
- cause: approximate landing search and exact axis cutoff
- confidence: sure

## The documented equivalence to a cued spring breaks after a brief settling window
- where: src/values/motion/laws/solve.ts:36 (SpringRun)
- scenario: Start from [0] toward [0] at velocity [70] with stiffness 4900, damping 0.14 and settle 1. The solved run finds a still time just before 22.45 ms and holds its rest at 23 ms. The plain-axis cued spring evaluated at 23 ms, after frames at 0 and 22 ms, still has speed above 1 and returns its moving pose. The public SpringRun documentation promises the same motion for those options, even though the pure solver is documented in the repository decisions to hold from the first qualifying time.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: API comment equates first-time landing with per-sample settling
- confidence: sure

## Files read

src/values/motion/laws/laws.ts
src/values/motion/laws/solve.ts
src/values/motion/laws/turns.ts

<!-- done: 3 findings, files read: 3 -->
