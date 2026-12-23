## Heatmap rounding makes entire rows and columns disappear on dense canvases
- where: apps/stress/src/scenarios/heatmap/view.ts:19 (draw)
- scenario: Select heatmap size 100 on a 2× display with a 286-by-200 CSS-pixel canvas. The 100,000-cell grid has about 378 columns and 265 rows. Rounding tile edges in CSS pixels gives many cells zero width or height even though the 572-by-400 backing canvas has enough pixels for every tile. Tile boundaries should retain backing-pixel precision.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tile edges quantized before device-pixel scaling
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 1 findings, files read: 3 -->
