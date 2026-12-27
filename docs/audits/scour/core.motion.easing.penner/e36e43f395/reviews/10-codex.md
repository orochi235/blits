## easeInExpo sends a retarget hundreds of times farther in the opposite direction
- where: src/values/motion/easing/penner.ts:329 (penner.easeInExpo)
- scenario: Use the documented `from: 'current'` on a `keys` voice to move a still numeric position from 0 to 100 with `easeInExpo` on its first segment. The first fitted line climbs 0.000977 in 0.000001 progress, so the retarget bend subtracts about 14,474 position units one-third of the way through. The position should leave rest and approach 100 with the requested ease. The initial line turns the reference curve's tiny endpoint jump into a finite slope of 977, which the bend applies across the segment.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs
- size: function
- cause: endpoint jump fitted as a steep finite ramp
- confidence: sure

## easeOutCirc sends a retarget far outside its requested range
- where: src/values/motion/easing/penner.ts:421 (penner.easeOutCirc)
- scenario: Retarget a still numeric position from 0 to 100 with `from: 'current'` and `easeOutCirc` on the first `keys` segment. The fitted first control point makes the starting slope 0.55079 / 0.00037, about 1,489. One-third of the way through, the bend subtracts about 22,054 position units from the roughly 75 produced by the curve. The circular curve has a vertical start, which the existing retarget code can recognize and leave unbent when the data preserves it.
- evidence: read
- severity: medium
- fix: scripts/penner/fit.mjs
- size: function
- cause: vertical tangent fitted as a steep finite slope
- confidence: sure

## Files read

src/values/motion/easing/penner.ts

<!-- done: 2 findings, files read: 1 -->
