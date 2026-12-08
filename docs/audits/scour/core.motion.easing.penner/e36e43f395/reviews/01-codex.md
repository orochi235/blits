## The ease-in-out cubic fit briefly moves a value away from its destination
- where: src/values/motion/easing/penner.ts:50 (penner.easeInOutCubic)
- scenario: Animate from 0 to 1000 with `curve('easeInOutCubic')`. At about 5.4% progress (Bézier parameter 0.03), the interpolated value is about −0.68, while the reference cubic has already advanced to about 0.63. The fit also goes past the destination before returning to it. Both reversals can move a view past its edge during a transition whose reference stays between its endpoints.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs
- size: function
- cause: error-only Bézier fitting allows reversal and overshoot on monotone curves
- confidence: sure

## Changing exported Penner data can corrupt a named easing for unrelated callers
- where: src/values/motion/easing/penner.ts:10 (penner)
- scenario: A JavaScript exporter assigns `penner.easeInQuad.bezier[0] = 2` while adapting the control points for another format. If the easing has not yet been resolved, a subsequent `curve('easeInQuad')` anywhere in the process throws a RangeError. If it has already been resolved, `curve` returns the cached original while the public table exposes the altered data. The shared named easing and its exported representation should stay consistent.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs
- size: function
- cause: readonly types leave the exported object and its nested arrays mutable at runtime
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 2 findings, files read: 1 -->
