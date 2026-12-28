## Mean stamps use the incoming weight as its share of the total
- where: apps/playground/src/widgets/FoldStamp/curves.ts:55 (stampCurves)
- scenario: Select mean and weight 1 in Controls. Every curve is horizontal: over any held value, the chart returns the incoming value. In a playground mix with two mean voices at weight 1, a held value of 0 followed by an incoming value of 1 gives 0.5. Unlike the fixed-weight last interpolation, a mean fold needs the accumulated weight as well as the held value. The stamp should show a stated held-weight baseline if it depicts a mean fold.
- evidence: read
- severity: medium
- size: design
- cause: absolute weight used as the interpolation fraction
- confidence: sure

## An empty letter stage produces an infinite grid stamp height
- where: apps/playground/src/widgets/FoldStamp/grid.ts:17 (gridHeight)
- scenario: Clear the text of a letter stage with a stagger expression. The stagger preview supplies zero columns, one row, and no values. The division returns Infinity, which goes into both the flow row height and the SVG height and viewBox. The empty stage needs a finite layout.
- evidence: read
- severity: medium
- size: line
- cause: aspect ratio divides by zero columns
- confidence: sure

## Stamp options accept bounds that the selected rule does not support
- where: apps/playground/src/widgets/FoldStamp/stamp.ts:13 (StampOptions)
- scenario: Render a FoldStamp for angle with bounds [0, 720]. The props type accepts the documented bounds option and the alt text announces it. The kit still uses a 360-degree channel, but sweepOf widens the chart to 720 and stampCurves uses that width as its wrap period. At zero weight the right half then plots 360 through 720 instead of wrapping at 360. For mean and last the same option can widen the chart while the stated clamp is silently absent. The stamp type should refuse bounds on these rules.
- evidence: read
- severity: low
- fix: apps/playground/src/widgets/FoldStamp/curves.ts, apps/playground/src/widgets/FoldStamp/FoldStamp.tsx, apps/playground/src/widgets/FoldStamp/FoldStamp.stories.tsx, apps/playground/src/widgets/FlowDiagram/style.ts
- size: design
- cause: bounds accepted independently of the rule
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

<!-- done: 3 findings, files read: 8 -->
