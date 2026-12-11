## Retargeting with easeOutBounce starts moving a stationary subject immediately
- where: src/values/motion/easing/penner.ts:881 (penner.easeOutBounce), src/values/motion/easing/penner.ts:1122 (pennerStarts.easeOutBounce)
- scenario: Use a numeric keys segment with `from: 'current'` to retarget a stationary position 1,000 pixels forward over one second, with `easeOutBounce` on the first segment. The named easing reports an initial slope of zero, so the retarget adds no correction for the easing's own slope. Its first two points have slope 0.000954 / 0.01123, so the subject leaves at about 85 pixels per second. The retarget should preserve the incoming speed of zero. The reference's first piece is quadratic and does leave at zero speed.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs, src/values/motion/easing/easing.ts
- size: design
- cause: finite reference slopes differ from the slopes of the evaluated fits
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 1 findings, files read: 1 -->
