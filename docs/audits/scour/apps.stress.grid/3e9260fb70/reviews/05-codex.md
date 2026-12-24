## Fractional cell edges show the canvas background between opaque readings
- where: apps/stress/src/grid.ts:48 (drawGrid)
- scenario: Draw three readings [1, 1, 0] into a cleared 101 × 34 canvas at device pixel ratio 1, using a range that has already seen 0 and 1. The 3-column layout puts the shared edge of the two white cells at x = 33⅔. Canvas antialiases each rectangle separately and composites the partially covered edge pixels, leaving background visible between two cells that should form a continuous opaque white region. The heatmap view avoids this at ratio 1 by using shared rounded edges.
- evidence: read
- severity: low
- size: function
- cause: fractional edges painted as separate rectangles
- confidence: likely

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/rng.ts

<!-- done: 1 findings, files read: 5 -->
