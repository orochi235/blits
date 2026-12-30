## Packing an array mean without a width passes individual numbers to its array lerp
- where: src/engine/fold/vec/vec.ts:208 (vec)
- scenario: Take the working `mean<[number, number]>({ lerp })` from `test/engine/fold/channels.test.ts` and compose it as `vec([channel, mean()])`. The result is typed as a three-number channel. When two voices contribute `[0, 2, 10]` and `[4, 6, 20]` with equal weights, it should produce `[2, 4, 15]`. With no explicitly registered width or rest on the first member, the constructor treats it as scalar. Its lerp receives 0 and 4 as if they were pairs, the scalar mean consumes the pairs' second coordinate, and the third coordinate is dropped. The composition needs to require a declared width for a rest-less array member.
- evidence: read
- severity: medium
- fix: src/engine/fold/mean.ts, src/types/channel.ts
- size: design
- cause: packing accepts rest-less array channels without requiring stored width metadata
- confidence: sure

## Retargeting a packed replacement axis can invent an intermediate mode
- where: src/engine/fold/vec/vecwide.ts:186 (vecWide)
- scenario: Use the two-probe setup from the step-lerp retarget test in `test/values/motion/keys.test.ts`, with an optional pair on `vec([vec(1, last<number>()), sum()])`. The outgoing role writes `[0, 0]` at 0 ms and `[1, 0]` at 16 ms. Cue linear 100 ms keys on the same role with `from: 'current'` and the sole target `[1, 0]`. At 32 ms the replacement axis should still be 1. Because its start and target agree, derivative sampling sees a constant axis and infers a zero derivative. The packed lerp never advertises the axis as discrete, so the key bend adds the outgoing speed to the constant mode and produces a fraction above 1.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: packed interpolation drops member discreteness metadata
- confidence: sure

## Files read

src/engine/fold/vec/vec.ts
src/engine/fold/vec/vecwide.ts

<!-- done: 2 findings, files read: 2 -->
