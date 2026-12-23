## The lane check can miss a mismatch in the measured frames
- where: apps/stress/src/scenarios/heatmap/scenario.ts:93 (snap)
- scenario: In the default 3,600-frame run, a transient lane discrepancy at frame 30 can disappear by frame 60 and settlement. Frame 30 is initially captured, then discarded when the stride doubles. The twin never compares it, and the run can pass despite the README's bitwise agreement criterion.
- evidence: read
- severity: medium
- fix: apps/stress/README.md if the intended contract is sampled agreement
- size: design
- cause: retrospective downsampling of the live trace
- confidence: sure

## Browser drawing can display the previous frame or caller-modified pixels
- where: apps/stress/src/scenarios/heatmap/scenario.ts:167 (draw)
- scenario: Make a browser scenario, step and read frames in order, then step once more and call draw before the next read. After the first read, draw always uses the saved output array, so it displays the previous frame even when the new frame changes cell heat. The Scenario draw contract calls for drawing the current state, and the read contract also allows callers to reuse their output array.
- evidence: read
- severity: low
- size: function
- cause: borrowed read buffer treated as a current-state cache
- confidence: sure

## Closing the heatmap leaves the lane snapshots allocated
- where: apps/stress/src/scenarios/heatmap/scenario.ts:174 (close)
- scenario: A client that retains closed scenarios, for example to associate final stats with previous runs, also retains each scenario's snapshot map. At size 100, each retained snapshot takes 4.8 MB, and up to 64 survive close. Closing should release the comparison data, which has no use after teardown.
- evidence: read
- severity: low
- size: line
- cause: close only tears down the mix
- confidence: sure

## Dense heatmaps skip entire rows or columns of cells
- where: apps/stress/src/scenarios/heatmap/view.ts:19 (draw)
- scenario: Select the supported size 100 on a narrow browser canvas. With 100,000 cells and a 240-by-400 CSS-pixel canvas, the near-square grid has about 245 columns and 409 rows. Rounding both rectangle edges in CSS pixels gives some columns zero width and some rows zero height. Those cells never appear, even at device pixel ratio 2 where the backing canvas has room for all of them.
- evidence: read
- severity: low
- size: function
- cause: snapping tile edges before the device-pixel transform
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 4 findings, files read: 3 -->
