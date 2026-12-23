## An owner rejects a linear easing that runs forward throughout its pass
- where: src/values/motion/easing/monotone.ts:4 (forwardCurve)
- scenario: Give an owner a 1000 ms remap over [0, 1000] with `{ linear: [[1, -2], [0, -1], [0, 0], [1, 1]] }`. During the entire played pass the curve is exactly u, with the required endpoints, but validation throws because the output decreases before progress zero.
- evidence: read
- severity: low
- fix:
- size: function
- cause: monotonicity check includes segments outside the played domain
- confidence: sure

## An owner clock reports motion while its linear remap is still on a plateau
- where: src/values/motion/easing/remap.ts:131 (childSpeed)
- scenario: Remap an owner's 1000 ms pass over [0, 1000] with `{ linear: [0, [0, 0.5], 1] }`. At owner time 499.95 ms its children are still at time zero and locally stationary. The speed sample spans 499.85 to 500.05 ms and returns approximately 0.5, so consumers such as clockSpeed treat child motion as running while the clock holds.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite difference crosses a known piecewise breakpoint
- confidence: sure

## A backward remap inverse can return the entrance of a step plateau
- where: src/values/motion/easing/remap.ts:109 (ownTime)
- scenario: Remap [100, 101] over 1000 ms with `{ steps: 10 }`. Read child time at owner time 150 ms, obtaining 100.1, then invert that reading backward. The children read that value throughout [100, 200) ms, so the backward edge is 200 ms. Subtracting 100 from the rounded reading yields about 0.09999999999999432, below the curve's plateau value of 0.1. The inverse therefore returns about 100 ms, dating the crossing a whole step late in reverse.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: normalization changes equality with a rounded source-time plateau
- confidence: sure

## A tween reports velocity before leaving a linear easing's plateau
- where: src/values/motion/easing/tweened.ts:50 (eased)
- scenario: Read a 1000 ms tween from 0 to 100 with `{ linear: [0, [0, 0.5], 1] }` at 499.95 ms. Its value is still zero and locally constant, but the velocity read samples through 500.05 ms and reports roughly 50 units per second.
- evidence: read
- severity: low
- fix: src/values/motion/easing/easing.ts, src/values/motion/easing/remap.ts
- size: function
- cause: finite difference crosses a known piecewise breakpoint
- confidence: sure

## A velocity callback can overwrite the sampled vector value
- where: src/values/motion/easing/velocity.ts:149 (fnRead)
- scenario: A vector function patch reuses a two-element scratch array for its callbacks, writing [3, 4] in at and [1, 2] in velocity. Ordinary play consumes at's [3, 4]. The paired read retains the array reference across the velocity callback and copies it afterward, returning [1, 2] as both the value and the velocity at unit clock speed.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: value snapshot is taken after the second callback
- confidence: sure

## Wave depth accepts symbol channels that the patch drops
- where: src/values/motion/easing/wave.ts:68 (planOf)
- scenario: Type an output as `{ x: number; [extra]?: number }` with a unique symbol extra and give wave depth `{ x: 1, [extra]: 2 }` without a kit. The depth type accepts both keys, but Object.entries leaves extra out of the writes and samples. Kits expressly exclude symbol channels, so the wave depth type should refuse the symbol entry.
- evidence: read
- severity: low
- fix:
- size: design
- cause: depth key type includes unsupported symbol channels
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/tweened.ts
src/values/motion/easing/velocity.ts
src/values/motion/easing/wave.ts

<!-- done: 6 findings, files read: 6 -->
