## Folding a traveled additive layer erases its coverage before reuse
- where: src/values/color/blend-modes.ts:200 (foldInto)
- scenario: Cue an additive color halfway through a key travel from two merged white layers to transparent. The traveled layer holds linear intensity 1 at coverage 0.5. With that one voice at full weight, folding it into the mix's pose writes the opaque add tag. Reuse the probed pose in `color(overlay())` over a mid-gray backdrop. It applies white at full opacity instead of clipping the unweighted layer to white and applying it at half opacity, as reusing the traveled layer directly does.
- evidence: read
- severity: medium
- fix: src/gpu/wgsl/channels.ts
- size: design
- cause: the additive accumulator unconditionally overwrites the fractional coverage tag
- confidence: sure

## Preparing a nearly opaque ordered stack discards most of its starting opacity velocity
- where: src/values/color/stacked-modes.ts:161 (prepareStackMotion)
- scenario: Start a spring on a vec containing an ordered color. Use a single white layer scaled to 0.999999 coverage as its start, and pass a velocity of +1 on the layer's opacity axis, with the other axes at zero. The current coverage is still below its cap, so its initial derivative is +1. Both forward samples land beyond the cap, and the calculation hands the spring a velocity of about +0.15.
- evidence: read
- severity: low
- fix:
- size: function
- cause: finite difference samples cross the coverage clamp
- confidence: sure

## Files read

src/values/color/blend-modes.ts
src/values/color/extremes.ts
src/values/color/stacked-modes.ts

<!-- done: 2 findings, files read: 3 -->
