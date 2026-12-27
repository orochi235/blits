## Penner fits with steep starts send keyed retargets backward
- where: src/values/motion/easing/penner.ts:326 (penner.easeInExpo), src/values/motion/easing/penner.ts:421 (penner.easeOutCirc)
- scenario: In the moving numeric channel setup in test/values/motion/keys.test.ts:364, cue a 500 ms `keys` segment with `from: 'current'`, a destination 20 units ahead, and an incoming velocity of +0.0001 units/ms. With `easeInExpo`, a probe 125 ms into the segment reads about 2,748 units behind the start. With `easeOutCirc`, it reads about 4,174 units behind. Both reference curves advance toward the destination. The fitted starting slopes are 977 and about 1,489, so the retarget subtracts a large correction over the whole segment to cancel a slope confined to the very start. The keyed reader already skips that correction for a jump or vertical tangent.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs, src/values/motion/easing/easing.ts
- size: design
- cause: endpoint fits turn jumps and vertical tangents into steep finite slopes
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 1 findings, files read: 1 -->
