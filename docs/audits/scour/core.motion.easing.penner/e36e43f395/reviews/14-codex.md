## The fitted bounce curves miss their intermediate contact points
- where: src/values/motion/easing/penner.ts:875 (penner.easeOutBounce), src/values/motion/easing/penner.ts:786 (penner.easeInBounce), src/values/motion/easing/penner.ts:964 (penner.easeInOutBounce)
- scenario: Animate a ball from y = 0 to a floor at y = 600 with `curve('easeOutBounce')` and check for contact when y reaches 600. Penner's reference reaches the floor three times before settling. The fitted local peaks are 0.999834, 0.999943, and 0.999523, so a contact check misses all three rebounds even if it samples at their peaks. The same omission keeps the in-bounce fits from reaching one or both of their intermediate contact boundaries.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs, scripts/penner/reference.mjs
- size: function
- cause: adaptive fitting does not preserve bounce contact points
- confidence: sure

## Files read

src/values/motion/easing/penner.ts
<!-- done: 1 findings, files read: 1 -->
