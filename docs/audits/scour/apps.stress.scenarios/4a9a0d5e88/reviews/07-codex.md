## Rechecking the heatmap compares different amounts of cooling
- where: apps/stress/src/scenarios/heatmap/scenario.ts:161 (check)
- scenario: Run the heatmap with ordinary seeded ticks through a frame with warm cells, then call check twice after playback. The second check multiplies the live heat by another 180 factors of 0.97 because the loop repeats without changing frame. Its fresh twin cools only once, so the final comparison can report a heat difference between lanes even when they agree under the same workload. Rechecking completed playback should give the same result, as exercised for other scenarios in apps/stress/test/deck.test.ts and apps/stress/test/kiosk.test.ts.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: check mutates live heat on every invocation
- confidence: sure

## Large heatmaps drop cells on high-density canvases
- where: apps/stress/src/scenarios/heatmap/view.ts:19 (draw)
- scenario: Select the allowed size 100 in the browser and draw into a 300 by 300 CSS-pixel canvas at device pixel ratio 2. The 100,000 cells tile to 316 columns and 317 rows. The physical canvas has 600 pixels on each axis, enough to show each row and column, but rounding both cell edges to whole CSS pixels gives some cells zero width or height. Their heat never appears. Aligning edges to device pixels preserves the shared edges and keeps those cells visible.
- evidence: read
- severity: low
- fix:
- size: function
- cause: tile edges rounded in CSS pixels
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 2 findings, files read: 3 -->
