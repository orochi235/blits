## Retargeting with easeInExpo or easeOutCirc sends a subject far past its starting position
- where: src/values/motion/easing/penner.ts:329 (penner.easeInExpo), src/values/motion/easing/penner.ts:421 (penner.easeOutCirc)
- scenario: Use the numeric `from: 'current'` cue in `test/values/motion/keys.test.ts` with a slowly moving subject, a 500 ms segment, and a target 20 units ahead. Select `easeInExpo` or `easeOutCirc` as the segment's easing. At one quarter of the segment, `easeInExpo` sends the subject about 2,748 units backward and `easeOutCirc` sends it about 4,173 units backward. Both curves should advance toward the target in this case. The fits turn the reference curves' initial jump or vertical tangent into finite slopes of 977 and about 1,489. The keyed retarget treats those as correctable slopes and subtracts the resulting correction across the full segment, even though both steep starts are confined to the beginning of the fit. The keyed reader already skips this correction for an initial jump or vertical tangent.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs, src/values/motion/easing/easing.ts
- size: design
- cause: endpoint fits hide nonfinite start slopes
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 1 findings, files read: 1 -->
