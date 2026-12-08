## A dot's turn tick erases previously drawn subjects
- where: apps/playground/src/blits/stages/draw.ts:121 (dot)
- scenario: Offset a later dot so its tick crosses an earlier dot or its glow. The tick punches a transparent hole through both subjects, including when the top dot is translucent. The cutout should expose the earlier subject beneath the top dot.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: destination-out on the shared stage canvas
- confidence: sure

## Sparse dot grids clip their resting circles at the stage edges
- where: apps/playground/src/blits/stages/draw.ts:49 (dotsLayout)
- scenario: Select a 2×2 dot grid on a 480×320 stage at scale 1. Each center is 40 px from two edges but each radius is 67.2 px, so all four resting circles are cropped. The layout should fit the resting circles inside the canvas.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: radius derived from spacing without accounting for edge clearance
- confidence: sure

## An authored black resolves to the theme accent
- where: apps/playground/src/blits/stages/draw.ts:92 (paint)
- scenario: Give a dot or letter fully covered black (0x000000). The color resolver returns 0, which paint passes through the legacy zero fallback, so the subject appears in the accent color. A written black should render as black.
- evidence: read
- severity: medium
- fix: apps/playground/test/draw.test.ts
- size: line
- cause: conflation of a resolved black pixel with the unwritten sentinel
- confidence: sure

## A paused stage keeps its old resolution when moved between displays
- where: apps/playground/src/blits/stages/Stage.tsx:75 (Stage)
- scenario: Pause playback and move the window from a 1× display onto a 2× display while its CSS dimensions and color scheme stay the same. The backing bitmap stays at 1× and looks blurry until a redraw is triggered. The stage should resize its bitmap when the pixel ratio changes.
- evidence: read
- severity: low
- fix:
- size: function
- cause: devicePixelRatio is sampled on redraw but never observed
- confidence: sure

## Tapping a new location leaves pointer-driven voices at the previous location
- where: apps/playground/src/blits/stages/Stage.tsx:103 (Stage)
- scenario: Open Bounded Glow on a touch screen and tap a dot near the edge without dragging. The tap picks the dot, but the glow remains around the old pointer position because there was no pointermove. The pointer should reach the tapped dot when contact begins.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the pointer position is forwarded only on pointermove
- confidence: sure

## Partially covered colors blend over the wrong base with shorthand theme colors
- where: apps/playground/src/blits/stages/draw.ts:91 (paint)
- scenario: Set the accent token to #abc and fade in a colored voice. Unwritten subjects correctly use #aabbcc, but the partially covered ones blend over #000abc because the 24-bit conversion reads the three digits literally. A fading subject should start from the same accent that the stage uses when it is unwritten.
- evidence: read
- severity: low
- fix:
- size: function
- cause: a CSS color is parsed as raw six-digit hex
- confidence: sure

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts
<!-- done: 6 findings, files read: 3 -->
