## A tween's landing check misses a hold at 1 when later linear stops are outside the pass
- where: src/values/motion/easing/easing.ts:433 (linearCurve)
- scenario: A 1000 ms tween uses `{ linear: [0, [1, 0.5, 1.05], [0.8, 1.2]] }`. Its sampled value reaches its target at 500 ms and stays there through the pass, but `lastStepOf` returns 1 because the last stop in the list has output 0.8. Landing is reported at 1000 ms instead of 500 ms.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: plateau detection scans the full stop list instead of the tween's sampled interval
- confidence: sure

## Backward velocity at a function remap jump uses the source on the wrong side
- where: src/values/motion/easing/easing.ts:190 (valueBelow)
- scenario: Play a patch with `at: u => ({ x: u * u })` and `velocity: u => ({ x: 2 * u })` backward through a voice remap `u => u < 0.5 ? u / 2 : (1 + u) / 2` over its full duration. At phase 0.5, the leaving slope is taken below the jump, but the patch's velocity is evaluated at source phase 0.75 instead of the incoming side's limit 0.25. The reported velocity has three times the expected magnitude. Encoding the same remap with packed linear points selects 0.25.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: the one-sided value helper falls back to the point value for function easings
- confidence: sure

## A cosine release is treated as a stationary owner at the pass start
- where: src/values/motion/easing/easing.ts:224 (slopeAt)
- scenario: An owner remaps `[0, 1000]` through `u => 1 - Math.cos(u * Math.PI / 2)`, the ordinary ease-in already used in `test/values/motion/easing-data.test.ts`. At its start, `startSlope` returns 0 and the sample at `NEAREST` also rounds to 0. This makes `childStands` true even though the clock immediately leaves 0, and causes the owner path to treat children as held at that time.
- evidence: read
- severity: low
- fix: src/values/motion/easing/easing.ts
- size: function
- cause: the resting-point check relies on a single sample too close to resolve the departure
- confidence: sure

## Files read

src/values/motion/easing/easing.ts
src/values/motion/easing/monotone.ts
src/values/motion/easing/remap.ts
src/values/motion/easing/stretches.ts

<!-- done: 3 findings, files read: 4 -->
