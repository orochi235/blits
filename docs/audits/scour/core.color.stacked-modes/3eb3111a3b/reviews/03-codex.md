## An ordered color jumps to a different composite between identical keyframes
- where: src/values/color/stacked-modes.ts:153 (stacking)
- scenario: With color(difference()), merge two opaque white contributions, then put that resulting stack at both ends of a keys track. Over black each exact stop renders black because the two layers invert twice. Between stops the channel lerp averages the stack into one opaque white layer, so it renders white. A track that repeats the same stack should hold the same composite through the segment.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interpolation flattens even identical multilayer endpoints
- confidence: sure

## Ordered color keys lose easing overshoot
- where: src/values/color/stacked-modes.ts:156 (stacking)
- scenario: Animate color(difference()) from opaque black to opaque 0x808080 with a keys segment easing of u => u + 0.5 * Math.sin(Math.PI * u). At 75% the eased fraction is greater than 1. The ordered lerp returns the target gray, so over black the highlight stops at 0x808080 instead of briefly traveling past it along OKLab. The target is well inside gamut, so no channel bound requires this plateau.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: ordered interpolation clamps the eased fraction before color interpolation
- confidence: sure

## A commuting blend can travel differently from two equivalent rest values
- where: src/values/color/blend-modes.ts:239 (blending)
- scenario: With color(screen()), use the channel's rest as the starting value in one interpolation and scale(oklab(0xffffff), 0) as the starting value in another. Both starting values leave every backdrop unchanged. Interpolating either to opaque white at u = 0.5, then folding the result and rendering over black, gives 0xbcbcbc from rest and 0x636363 from the zero-weight layer. The raw rest is read as transparent, while the tagged zero-weight layer is read as opaque black. Fading a contribution all the way to rest should give the same starting point for the next travel.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: raw rest and the tagged neutral layer use different coverage in interpolation
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/oklab.ts
src/values/color/stack-blends.ts
src/values/color/stacked-modes.ts

<!-- done: 3 findings, files read: 4 -->
