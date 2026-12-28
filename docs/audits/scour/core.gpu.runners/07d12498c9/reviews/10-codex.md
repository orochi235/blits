## A non-looping square wave can hold the wrong value after its duration
- where: src/gpu/runners/wave.ts:27 (runnerFor)
- scenario: Cue a 1000 ms square wave on a sum channel with cycles 1.4, phase 0.1, depth 1, and no loop. At 1300 ms the held phase is 1. The CPU gets 1.5 cycles and holds -1. The GPU reduces f32(1.4) to 0.3999999761581421 and adds f32(0.1), leaving the result below 0.5 and holding +1. Sampling one f32 time step on either side of 1300 ms still gives the CPU's held -1.
- evidence: read
- severity: medium
- size: function
- cause: held endpoint computed from rounded cycle and offset
- confidence: sure

## A stepped angle can stay on the wrong side of the half-turn cut
- where: src/gpu/runners/keys-pack.ts:128 (keysPack)
- scenario: Key an angle() from 179.999999° to 180.000001° over 1000 ms with two jump-end steps and voice weight 0.5. At 750 ms the easing holds the midpoint, 180°, which the CPU wraps to -180° before weighting to -90°. Packing nudges the origin down to 179.99998474121094° and adds the authored 0.000002° travel to that nudged origin. The packed endpoint rounds back to the nudged origin, so the GPU midpoint folds to approximately +90°. Nearby times within the same step still yield -90° on the CPU.
- evidence: read
- severity: low
- fix: src/gpu/runners/keys.ts
- size: design
- cause: stop rounding applied to the whole interpolation segment
- confidence: sure

## Files read

src/gpu/runners/keys-pack.ts
src/gpu/runners/keys.ts
src/gpu/runners/motion.ts
src/gpu/runners/wave.ts

<!-- done: 2 findings, files read: 4 -->
