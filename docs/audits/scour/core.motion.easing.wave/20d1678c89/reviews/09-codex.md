## The wave constructor silently drops option getters that a copied wave honors
- where: src/values/motion/easing/wave.ts:140 (wave)
- scenario: Pass an options instance with an own field `depth = { x: 2 }` and a class getter `get shape(): WaveShape { return 'square'; }` to `wave<unknown, { x: number }>(1000, options)`. At phase 0 the patch writes 0 because the spread drops the getter and the plan defaults to sine. The same options instance on a patch copy's `wave` field writes 2. Both should honor the requested square shape.
- evidence: read
- severity: low
- fix:
- size: line
- cause: object spread only captures own enumerable fields
- confidence: sure

## A copied wave accepts an inherited kit channel the constructor refuses
- where: src/values/motion/easing/wave.ts:107 (planOf)
- scenario: With a numeric `x` and a saved `mul()` channel, put `get x() { return channel; }` on the prototype of a class used for the wave options' kit. A fresh wave with this kit refuses it in `keptKit`. A spread copy with that kit under `wave.kit` is accepted by a mix using the saved channel as its own `x` and swings around 1. The same own-channel rule should apply when taking a copied wave's kit.
- evidence: read
- severity: low
- fix:
- size: line
- cause: plan reads the copied kit by property lookup without the constructor's kit validation
- confidence: sure

## A backward square wave takes opposite sides of its midpoint on CPU and GPU
- where: src/values/motion/easing/wave.ts:151 (at)
- scenario: Cue a 1000 ms square wave with `cycles: -1`, `phase: 0.7`, and `depth: { x: 2 }`. At 200 ms the CPU computes `0.7 - 0.2` as `0.49999999999999994`, so it still writes +2. The GPU wraps the negative travel before adding the starting phase, landing at 0.5 and writing -2. The documented second half starts at this midpoint. The discrepancy changes the output by the full peak-to-peak swing.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace-plan.ts
- size: function
- cause: CPU adds starting phase before wrapping cycle travel
- confidence: sure

## Files read
src/values/motion/easing/wave.ts
<!-- done: 3 findings, files read: 1 -->
