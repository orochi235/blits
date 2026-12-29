## Ordered color motion loses launch velocity near full coverage
- where: src/values/color/stacked-modes.ts:161 (prepareStackMotion)
- scenario: Use a spring on a packed vector with an ordered color member. Start that member from an opaque white layer scaled to 0.999999 coverage and give its stored opacity axis a velocity of +1, with zero velocity on its other axes. The initial compact coverage is 0.999999 and its local rate is still +1. Both forward samples cross the opacity cap and return 1, so the conversion launches the spring at roughly +0.15 instead. The velocity should follow the uncapped branch at release, since the starting coverage is below 1.
- evidence: read
- severity: low
- fix: src/values/color/stacked-modes.ts
- size: function
- cause: the finite difference samples across the coverage cap
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts
<!-- done: 1 findings, files read: 3 -->
