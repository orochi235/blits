## Glow tracks a captured pen by its original target instead of the card under its tip
- where: site/src/live/examples/glow.ts:54 (pointermove handler)
- scenario: On a touchscreen with a hover-capable pen and implicit pointer capture, press the first card and drag the tip onto the second without lifting. Capture keeps targeting the first card and suppresses the boundary events, while this handler only hit-tests touch pointers. The first card stays raised and the second stays flat until capture ends. The highlight should follow the pen tip during the drag.
- evidence: read
- severity: low
- fix:
- size: function
- cause: coordinate hit testing is restricted to touch
- confidence: sure

## Switching from Cycle to a nearly opposite brand makes the mock hue snap during the crossfade
- where: site/src/live/examples/retheme.ts:18 (THEME)
- scenario: Click Coral as Cycle approaches the hue opposite Coral, around the middle of its eight-second lap. The brand role interpolates the two OKLab chroma vectors in a straight line. Near cancellation, the hue blend takes the angle of an almost-zero vector and applies it at the token's chroma, so the Publish fill can swing through a large angle between adjacent frames. The brand crossfade should change the visible hue smoothly.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the hue blend normalizes chroma after Cartesian role interpolation
- confidence: likely

## Files read

site/src/live/examples/glow.ts
site/src/live/examples/inks.ts
site/src/live/examples/retheme.ts
site/src/live/examples/reveal.ts

<!-- done: 2 findings, files read: 4 -->
