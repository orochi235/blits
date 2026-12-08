## The last stamp ignores the selected voice weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves)
- scenario: In Controls, choose last and drag Weight from 1 to 0. The image is identical even though its alternative text changes and StampOptions promises that a zero-weight voice leaves the fold unchanged. The live flow diagram likewise shows the same last stamp for an inactive voice and a fully active one.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
- size: design
- cause: gate sweep replaces the requested weight
- confidence: sure

## The last stamp depicts the wrong gate threshold
- where: apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)
- scenario: With the default mix band, a last voice writing 0.8 at weight 0.25 replaces a held 0.5. The stamp's plotted curves still show the held 0.5 at that weight because last.lerp steps at 0.5, whereas the mix admits the voice at positive weights such as 0.25.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interpolation midpoint used as mix gate
- confidence: sure

## Glowing curves composite together before additive blending
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:76 (stampSvg)
- scenario: Choose glowing sum at weight 0 so all curves coincide. The paths composite over each other with ordinary source-over, then their group blends with the halo. The overlapping paths should each add light, as the glowing look promises, but the group-level blend cannot add light between siblings.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: additive blend attached to the enclosing group
- confidence: sure

## The last stamp draws an intermediate ramp through a discrete switch
- where: apps/playground/src/widgets/FoldStamp/curves.ts:75 (gateCurves)
- scenario: In the plotted last sweep, a voice near 1 leaves the held value at 0.5 at sample 47/96 and replaces it at sample 48/96. The renderer connects those samples with a diagonal, portraying intermediate output just before the switch. A step needs both sides drawn at the same x coordinate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: uniform sampling across a discontinuity
- confidence: sure

## Grid stamps clip the glow on ordinary single-row layouts
- where: apps/playground/src/widgets/FoldStamp/grid.ts:47 (gridSvg)
- scenario: Draw a 16-column, one-row grid at 128 px. Its dot group is about 5.5 px tall, so the object-relative filter region adds only about 0.55 px above and below it. The 1.2 px Gaussian blur is cut off at those horizontal boundaries even though the stamp has space for the halo.
- evidence: read
- severity: low
- fix:
- size: line
- cause: blur bounds tied to the height of the dot group
- confidence: sure

## A finite grid maximum can produce an invalid fill color
- where: apps/playground/src/widgets/FoldStamp/grid.ts:40 (gridSvg)
- scenario: Draw a two-cell grid with values [-1e308, 1e308]. The span overflows, and the second cell divides Infinity by Infinity. Its HSL hue is NaN instead of the top ramp color.
- evidence: read
- severity: low
- fix:
- size: function
- cause: overflow while normalizing finite extrema
- confidence: sure

## The grid renderer can throw before drawing a large valid grid
- where: apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)
- scenario: Pass a 1000-by-1000 grid with a million finite values. The array fits in memory, but spreading it into Math.min exceeds the argument limit in common JavaScript engines and throws instead of returning SVG.
- evidence: read
- severity: low
- fix:
- size: function
- cause: one function argument per finite cell
- confidence: sure

## Files read

apps/playground/src/widgets/FoldStamp/FoldStamp.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.module.css
apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
apps/playground/src/widgets/FoldStamp/FoldStamp.tsx
apps/playground/src/widgets/FoldStamp/curves.ts
apps/playground/src/widgets/FoldStamp/grid.ts
apps/playground/src/widgets/FoldStamp/index.ts
apps/playground/src/widgets/FoldStamp/stamp.ts
<!-- done: 7 findings, files read: 8 -->
