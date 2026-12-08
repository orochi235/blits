## The last-rule stamp ignores the selected voice weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:34 (stampCurves)
- scenario: Select last in Controls and change weight from 0 to 1. The same SVG appears both times, including winning voice values at weight 0, although the option promises to show the fold at the supplied weight and to pass the held value through at 0.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
- size: function
- cause: the gate plot substitutes a weight sweep for the weight argument
- confidence: sure

## The glowing stamp composites overlapping paths before applying additive blending
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:75 (stampSvg)
- scenario: Render a glowing sum stamp at weight 0, when all curves lie on the same diagonal. The paths composite with ordinary source-over inside one group, then the flattened group blends with its backdrop. The coincident curves should add light to one another and burn toward white as the glowing line style promises.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: additive blending is applied to the group instead of individual paths
- confidence: sure

## The last-rule weight sweep shows the interpolation midpoint as the mix's gate
- where: apps/playground/src/widgets/FoldStamp/curves.ts:77 (gateCurves)
- scenario: With 0.5 held and an incoming value of 0.9 at weight 0.25, the stamp shows 0.5. A default mix takes 0.9 because any positive weight admits the whole last contribution. The SVG also joins the samples on either side of its depicted switch with a sloped line, implying intermediate outputs where the gate can only hold or replace.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampled channel interpolation stands in for the mix's discrete admission rule
- confidence: sure

## Large grids can throw while computing the color range
- where: apps/playground/src/widgets/FoldStamp/grid.ts:26 (gridSvg)
- scenario: Call the exported gridSvg with 512 rows, 512 columns and 262,144 finite cell values. Spreading the values into Math.min and Math.max exceeds the argument limit on common JavaScript engines, so the call can throw instead of returning a stamp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: unbounded function argument spread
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

<!-- done: 4 findings, files read: 8 -->
