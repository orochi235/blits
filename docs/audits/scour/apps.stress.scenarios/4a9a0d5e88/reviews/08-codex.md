## Dense heatmaps silently omit cells from the canvas
- where: apps/stress/src/scenarios/heatmap/view.ts:21 (draw)
- scenario: Set the browser heatmap to the allowed size 100 on a 320 by 200 CSS-pixel canvas. The 100,000 cells tile into 400 columns and 250 rows, so both cell dimensions are 0.8 CSS pixels. Rounding both edges to whole CSS pixels gives some cells zero width or height, and their heat never appears. On a 2× display there are enough backing pixels to show these cells, but the CSS-coordinate rounding still drops them.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: grid edges snapped to CSS pixels
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 1 findings, files read: 3 -->
