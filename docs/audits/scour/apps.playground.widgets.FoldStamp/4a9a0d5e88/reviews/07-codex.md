## The mean stamp treats the new voice's weight as its share of the total
- where: apps/playground/src/widgets/FoldStamp/curves.ts:55 (stampCurves)
- scenario: Select mean in Controls at weight 1. Where the held mean is 0 and the incoming voice supplies 0.5, the stamp draws 0.5 regardless of what is held. If the held mean came from a single voice at weight 1, the mix returns 0.25. The chart needs a stated prior total weight and must divide the incoming weight by the combined total.
- evidence: read
- severity: medium
- size: function
- cause: raw voice weight passed to the interpolator
- confidence: sure

## A zero-weight max stamp can raise the held value
- where: apps/playground/src/widgets/FoldStamp/curves.ts:53 (stampCurves)
- scenario: In the playground, select max and set its bounds to [-1, 1], then pause at a point where its voice has not started so the diagram's stamp weight is 0. Over the negative half of the held-value sweep, every curve rises to 0 because max compares against the scaled contribution of 0. The stamp promises to pass the held value through at 0, so that half should retain its negative values.
- evidence: read
- severity: medium
- size: line
- cause: zero-weight voice still merged
- confidence: sure

## Bounds accepted by the angle stamp change its wrap period
- where: apps/playground/src/widgets/FoldStamp/curves.ts:50 (stampCurves)
- scenario: Render a FoldStamp with rule="angle" and bounds={[0, 400]}, which its props accept. The kit ignores the bounds and makes a 360-degree angle channel, while the chart wraps at 400, so a result of 365 is drawn near the top instead of at 5 degrees. The stamp options should reject bounds for angle, mean, and last, matching the playground's rule selector and loader.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FoldStamp/stamp.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: design
- cause: unsupported bounds reused as the angular period
- confidence: sure

## Empty letter stages generate a stagger stamp with infinite height
- where: apps/playground/src/widgets/FoldStamp/grid.ts:18 (gridHeight)
- scenario: Load a letters stage with empty text and a voice with a valid stagger expression. The loader accepts it, subjectsOf returns no letters, and delaysOf supplies cols: 0, rows: 1, values: []. gridHeight divides by zero, so the SVG gets an invalid infinite height and viewBox, and the FlowDiagram image row also receives an infinite height. An empty stage needs a finite empty strip or no stamp.
- evidence: read
- severity: medium
- size: line
- cause: zero columns used as aspect-ratio divisor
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
<!-- done: 4 findings, files read: 8 -->
