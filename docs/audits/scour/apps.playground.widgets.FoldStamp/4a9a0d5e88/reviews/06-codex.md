## The last-rule stamp delays replacement until half weight
- where: apps/playground/src/widgets/FoldStamp/curves.ts:55 (stampCurves)
- scenario: In Controls, select last and set weight to 0.3. The stamp shows the accumulated value passing through because the channel's interpolation steps at 0.5. A new unroled voice on the default mix passes the replacement band at any positive weight and writes its own value, so the curves should already be horizontal.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: interpolation midpoint used as the replacement band
- confidence: sure

## The mean stamp uses the incoming weight as the interpolation fraction
- where: apps/playground/src/widgets/FoldStamp/curves.ts:55 (stampCurves)
- scenario: In Weights, compare mean at full weight to a mix where a full-weight voice contributes 0.25 and a second full-weight voice contributes 0.75. At x = 0.25 the curve for 0.75 shows 0.75, but the mix returns 0.5. The stamp needs to account for the weight already folded and state which accumulated weight it assumes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: accumulated weight omitted from mean calculation
- confidence: sure

## Bounds accepted for unbounded rules can distort the stamp
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:12 (StampOptions)
- scenario: Pass rule angle and bounds [0, 720] to FoldStamp. The image alt text advertises the bounds and the graph wraps at 720 degrees because its sweep maximum doubles as the wrap period. The kit ignores those bounds and its angle still turns every 360 degrees. The option type should refuse bounds for angle, mean, and last, as the composition loader already does.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FoldStamp/curves.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: design
- cause: unbounded rules accept bounds and the sweep uses them
- confidence: sure

## The grid stamp emits infinite dimensions for an empty letters stage
- where: apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)
- scenario: Clear the letters text in CompositionControls on a composition with a stagger. subjectsOf returns no subjects, and delaysOf passes a zero-column, one-row grid with no values. gridHeight divides by zero, so gridSvg emits an invalid SVG height and viewBox, and FlowDiagram gives its image row infinite height. An empty stage needs finite geometry.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: division by an empty grid's column count
- confidence: sure

## The image clips plotted endpoints at the smallest story size
- where: apps/playground/src/widgets/FoldStamp/FoldStamp.module.css:3 (.stamp)
- scenario: Set Controls to size 32, rule sum, and weight 1. The highest curve reaches the top-right plot endpoint at (29.5, 2.5), inside the SVG's scaled 2.5 px clip radius but outside the img element's fixed 10 px rounded corner. The image cuts off the end of the curve that stampSvg draws.
- evidence: read
- severity: low
- fix:
- size: line
- cause: fixed image radius overrides size-scaled SVG clipping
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
