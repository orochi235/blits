## Square and saw waves can take the wrong side of a jump during playback
- where: src/gpu/runners/wave.ts:27 (runnerFor)
- scenario: Play a square wave with cycles 5.2, phase offset 0.9, and depth 1 on a sum channel. Halfway through, the CPU evaluates 0.5 × 5.2 + 0.9 = 3.5 and emits -1. The GPU's packed cycle count gives a fractional cycle of about 0.5999999. Adding the packed offset leaves the phase below the half-cycle jump, so it emits +1.
- evidence: read
- severity: medium
- fix: src/gpu/runners/wave.ts
- size: function
- cause: discontinuity check covers only the initial phase
- confidence: sure

## A keyframe segment can miss a step at its exact midpoint
- where: src/gpu/runners/keys.ts:59 (track)
- scenario: In a 1000 ms keys patch on a sum channel, set stops at 0.4 and 0.6 with values 0 and 100 and put `ease: { steps: 2 }` on the second stop. At 500 ms the CPU computes a segment fraction of exactly 0.5 and emits 50. The GPU reads the packed stops as about 0.400000006 and 0.600000024, computes a fraction below 0.5, and emits 0.
- evidence: read
- severity: medium
- fix: src/gpu/runners/keys-pack.ts, src/gpu/runners/keys.ts
- size: design
- cause: rounding segment bounds before evaluating a discontinuous easing
- confidence: sure

## Files read
src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts
<!-- done: 2 findings, files read: 4 -->

