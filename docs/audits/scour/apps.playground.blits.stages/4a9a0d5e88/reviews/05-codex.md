## A dot's turn tick erases pixels painted by other subjects
- where: apps/playground/src/blits/stages/draw.ts:121 (dot)
- scenario: Give one dot a large glow and move its neighbor into that glow. Drawing the neighbor cuts its turn tick through both its own fill and the first dot's glow, exposing the stage background where the underlying glow should remain.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: destination-out compositing on the shared canvas
- confidence: sure

## Sparse grids clip their resting dots at the canvas edges
- where: apps/playground/src/blits/stages/draw.ts:49 (dotsLayout)
- scenario: On a 480 × 400 stage with a 2 × 2 grid at default scale, each corner dot has radius 89.6 px but its center is only 40 px from two edges. All four resting dots are visibly cut off. The resting radius should fit within the canvas.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: radius from grid spacing without an edge clearance limit
- confidence: sure

## Small stages reverse dot axes while pointer mapping collapses them
- where: apps/playground/src/blits/stages/draw.ts:41 (dotsLayout)
- scenario: Render a 2-column grid in a 60 px wide canvas. Its column centers are 40 px and 20 px, but pointer movement over either center reports column 0 to an around selector. The centers should stay ordered and each center should map to its own column.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed padding produces negative spacing and the inverse drops it
- confidence: sure

## An authored opaque black color appears as the theme accent
- where: apps/playground/src/blits/stages/draw.ts:92 (paint)
- scenario: Choose #000000 in a color key and let a replace-color voice reach full coverage. The authored color is encoded as a covered pose and converts back to packed RGB 0. Passing that result through cssColor shows the accent, even though the color column already distinguishes an unwritten pose with NaN.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: packed black and missing color conflated after conversion
- confidence: sure

## Partial color blends use the wrong underlay for non-hex accent tokens
- where: apps/playground/src/blits/stages/draw.ts:91 (paint)
- scenario: Set the accent token to rgb(122, 162, 255) and fade in a color voice. Unwritten subjects correctly use that accent as a CSS fill, but partial coverage blends against black because the same token becomes NaN when parsed as hex. Equivalent hex and rgb tokens should produce the same fade.
- evidence: read
- severity: low
- fix: apps/playground/src/blits/stages/Stage.tsx
- size: function
- cause: CSS color string treated as six-digit hex
- confidence: sure

## Moving a paused stage to a higher-density screen can leave it blurry
- where: apps/playground/src/blits/stages/Stage.tsx:75 (Stage)
- scenario: With playback paused and the canvas CSS box and color scheme unchanged, move the window from a 1× display to a 2× display without interacting with the stage. The canvas keeps its 1× backing store until a redraw happens for another reason. Its backing dimensions should follow the new pixel ratio.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pixel ratio read only after unrelated redraw triggers
- confidence: likely

## Files read

apps/playground/src/blits/stages/Stage.module.css
apps/playground/src/blits/stages/Stage.tsx
apps/playground/src/blits/stages/draw.ts

<!-- done: 6 findings, files read: 3 -->
