## Fallback grid draws seams between adjacent opaque cells
- where: apps/stress/src/grid.ts:48 (drawGrid)
- scenario: At device pixel ratio 1, draw two fallback readings in a 101 × 50 canvas. The two-column layout puts their shared edge at x = 50.5. On a canvas that antialiases fractional rectangle edges, each fill covers half the boundary pixel and source-over compositing lets the cleared background show through. Adjacent cells should cover the shared boundary completely.
- evidence: read
- severity: low
- fix:
- size: function
- cause: independently rasterized fractional cell edges
- confidence: likely

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/paint.ts
apps/stress/src/rng.ts

<!-- done: 1 findings, files read: 5 -->
