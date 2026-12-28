## Clearing a letters stage gives its stagger stamp an infinite height
- where: apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)
- scenario: In the stagger-wave composition, switch to a letters stage and clear its text. The stage editor accepts empty text, and the stagger preview produces zero columns, one row, and no values. The height calculation divides by zero, so the diagram receives an infinite slot height and the SVG contains an invalid infinite height and viewBox. An empty stage needs a finite layout.
- evidence: read
- severity: medium
- size: line
- cause: division by an empty column count
- confidence: sure

## The mean stamp uses raw weight where the fold uses a share of total weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:55 (stampCurves)
- scenario: In the weight controls, a mean stamp at weight 1 collapses every curve to a horizontal line at its incoming value. When another full-weight voice already holds a mean, the mix gives the new voice half of the combined weight, so the output still depends on the held value. The stamp presents interpolation progress as a voice weight without specifying a prior weight or labeling the fraction as a share.
- evidence: read
- severity: medium
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx
- size: design
- cause: raw voice weight used as mean interpolation progress
- confidence: sure

## A zero-weight max stamp can erase a negative held value
- where: apps/playground/src/widgets/FoldStamp/curves.ts:54 (stampCurves)
- scenario: Set a max channel's bounds to [-1, 1] in the Playground Rules panel. For a zero-weight stamp over a held value of -0.5, the max of the held value and the scaled contribution of 0 is 0. The stamp's weight contract says the held value passes through at zero, which would leave -0.5 within these bounds.
- evidence: read
- severity: low
- size: line
- cause: merging a zero-weight contribution into the held value
- confidence: sure

## Angle stamps accept bounds that change the displayed wrap period
- where: apps/playground/src/widgets/FoldStamp/curves.ts:50 (stampCurves)
- scenario: A typed caller such as a FoldStamp story can pass rule="angle" and bounds={[0, 720]}. The kit still uses a 360-degree channel, while the stamp wraps its output at 720 and the component describes the supplied bounds in its alt text. Since angle takes no bounds, the stamp's props should refuse that combination. Mean and last likewise accept bounds that the channel ignores.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.tsx, apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: design
- cause: the stamp accepts bounds for every rule
- confidence: sure

## Narrow bounded curves clip the glowing stamp's halo
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:79 (stampSvg)
- scenario: Use the default glowing sum stamp with bounds [0, 0.1], which the Playground Rules panel accepts. At 128 px, the curves can span only 5.4 px vertically, so the filter's 10% vertical margin gives the 1.4 px blur just 0.54 px of room on each side. The filter crops the glow close to the curve group even though the stamp has room to draw it.
- evidence: read
- severity: low
- size: line
- cause: blur region sized to the curve bounds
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

<!-- done: 5 findings, files read: 8 -->
