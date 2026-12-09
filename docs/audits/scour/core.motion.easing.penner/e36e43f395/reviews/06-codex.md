## Fitted Expo and Circ starts send keyed retargets far past their starting values
- where: src/values/motion/easing/penner.ts:329 (easeInExpo), src/values/motion/easing/penner.ts:421 (easeOutCirc)
- scenario: Retarget a stationary numeric channel from 0 to 1 with `keys` and `from: 'current'`, using `easeInExpo` on the first segment. The stop at progress 0.000001 gives `startSlope` a finite slope of 977. The retarget subtracts that slope across the entire segment, so at one-third progress the channel reads about −144.73. `easeOutCirc` has the same failure because its first Bézier control gives a finite slope of `0.55079 / 0.00037`, producing about −220 at one-third progress. The reference Expo starts with a jump and the reference Circ with a vertical tangent. The retarget code already skips its finite-slope correction for both kinds of start.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs
- size: function
- cause: value-only fitting turns jumps and vertical tangents into steep finite starting slopes
- confidence: sure

## Files read
src/values/motion/easing/penner.ts
<!-- done: 1 findings, files read: 1 -->
