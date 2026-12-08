## The last-rule stamp switches at half weight while the default mix switches at any positive weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)
- scenario: With a held value of 0.5 and an incoming last-rule value near 0.9, the stamp still shows 0.5 at weight 0.25. The default mix has already switched to the incoming value. Connecting samples across the threshold also draws a short ramp through values the gate never returns.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: channel interpolation used as the mix's weight gate
- confidence: sure

## The weight control has no effect on the last-rule stamp
- where: apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves)
- scenario: Select last in Controls and move weight from 1 to 0. The exact same SVG is produced even though the incoming voice is now off and the documented zero-weight picture is pass-through.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
- size: design
- cause: last-rule branch drops the selected weight
- confidence: sure

## Glowing curves composite together before additive blending
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:75 (stampSvg)
- scenario: Set glowing sum to weight 0. All 22 curves coincide, but their strokes source-over each other inside one group and the resulting group blends as one image. The overlap cannot accumulate the light of the individual strokes as the glowing style promises.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: additive blend applied to the curve group instead of the paths
- confidence: sure

## A single row of small dots clips its glow above and below
- where: apps/playground/src/widgets/FoldStamp/grid.ts:47 (gridSvg)
- scenario: Draw a 48-column, one-row stage at size 128. The dot group is about 1.8 px tall, so the filter's 10% vertical margin allows only about 0.18 px outside it despite a 1.2 px blur standard deviation and ample room in the stamp. The halo cuts off along the row instead of fading out.
- evidence: read
- severity: low
- fix:
- size: line
- cause: filter margin scales with the dot bounds instead of the blur
- confidence: sure

## A grid with finite values across an overflowing range loses its high-end color
- where: apps/playground/src/widgets/FoldStamp/grid.ts:40 (gridSvg)
- scenario: Draw a 3 × 1 grid with values [-1e308, 0, 1e308]. All three values are finite, but the span overflows to Infinity. Zero gets the same hue as the minimum and the maximum emits hsl(NaN …) instead of the high-end hue.
- evidence: read
- severity: low
- fix:
- size: line
- cause: endpoint subtraction overflows before normalization
- confidence: sure

## Large grids can throw before generating the SVG
- where: apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)
- scenario: Pass a 400 × 400 grid with one finite value per cell to the exported renderer. Spreading 160,000 values into Math.min can exceed the JavaScript engine's argument limit and throw instead of returning a stamp.
- evidence: read
- severity: low
- fix:
- size: function
- cause: function arguments scale with the number of cells
- confidence: likely

## Files read

apps/playground/src/widgets/FoldStamp/FoldStamp.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
apps/playground/src/widgets/FoldStamp/FoldStamp.tsx
apps/playground/src/widgets/FoldStamp/curves.ts
apps/playground/src/widgets/FoldStamp/grid.ts
apps/playground/src/widgets/FoldStamp/index.ts
apps/playground/src/widgets/FoldStamp/stamp.ts

<!-- done: 6 findings, files read: 8 -->
