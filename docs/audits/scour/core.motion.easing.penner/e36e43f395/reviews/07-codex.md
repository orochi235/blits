## Penner's starting slopes break velocity matching for fitted curves
- where: src/values/motion/easing/penner.ts:1118 (pennerStarts)
- scenario: Retarget a moving numeric channel with `keys(500, [{ at: 1, delta: { x: target } }], { ease: 'easeInElastic' })` and `from: 'current'`, using the moving-channel setup in `test/values/motion/keys.test.ts:364`. The fitted curve starts on a straight segment from `[0, 0]` to `[0.001855, 0.134792]`, with a finite positive slope of about 0.01376. The table reports negative infinity, so the keyed read skips the velocity correction entirely. With 20 units left to travel and a prior speed of 0.02 units/ms, the new segment leaves at about 0.00055 units/ms instead of 0.02. Passing `penner.easeInElastic` as data initially applies the correction, but any call to `curve('easeInElastic')` overwrites the slope on the same cached function and changes subsequent retargets using that data.
- evidence: read
- severity: medium
- fix: src/values/motion/easing/easing.ts, scripts/penner/fit.mjs, test/values/motion/easing/penner.test.ts
- size: function
- cause: reference derivatives override fitted derivatives on shared curves
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 1 findings, files read: 1 -->

