## Some monotone Penner easings reverse direction or overshoot
- where: src/values/motion/easing/penner.ts:48 (penner)
- scenario: A 0-to-100 tween with `easeInOutCubic` is about −0.088 at 1.85% progress and 100.088 at 98.15%, so it moves outside its endpoints before reversing direction. The reference cubic stays in range and advances monotonically. The same fit artifact affects `easeInCubic`, `easeOutCubic`, `easeOutQuart`, `easeInQuint`, `easeOutQuint`, `easeOutSine`, and `easeInOutSine`.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs
- size: function
- cause: fitting bounds position error without preserving monotonicity
- confidence: sure

## Editing the public easing data can make CSS output disagree with named curves
- where: src/values/motion/easing/penner.ts:10 (penner)
- scenario: A JavaScript host calls `curve('easeInQuad')` and then changes `penner.easeInQuad.bezier[1]` to 0.5 while customizing a CSS export. The exported data changes for all consumers but the named curve keeps using the old control point because its original entry is already cached by identity. The built-in definition should stay stable across consumers and keep the exported data consistent with named evaluation.
- evidence: read
- severity: low
- fix: scripts/penner/fit.mjs
- size: function
- cause: readonly types leave the shared runtime data mutable
- confidence: sure

## Files read
src/values/motion/easing/penner.ts
<!-- done: 2 findings, files read: 1 -->
