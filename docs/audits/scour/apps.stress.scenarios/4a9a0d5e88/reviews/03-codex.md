## Browser animation time follows the display frame count
- where: apps/stress/src/scenarios/heatmap/scenario.ts:59 (advance), apps/stress/src/scenarios/idle.ts:35 (step)
- scenario: Open the stress page on a 120 Hz display → both mixes advance by about two seconds per wall-clock second because the page feeds one integer frame per animation callback and the scenarios multiply it by a fixed 60 Hz interval. The browser demos should sync to the animation frame timestamp while the benchmark can still supply synthetic 60 Hz timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic benchmark time also drives browser playback
- confidence: sure

## Heatmap heat fades and the tick-rate cycle bypass the mix
- where: apps/stress/src/scenarios/heatmap/scenario.ts:46 (advance)
- scenario: Pause the heatmap mix in the debug panel while the page continues stepping → the sine-driven workload continues cycling by frame number, and cell heat continues changing through external arrays and touched inputs even with mix time stopped. Both the repeating rate envelope and the heat fade should follow mix time as required by CLAUDE.md.
- evidence: read
- severity: medium
- size: design
- cause: frame-derived oscillator and per-frame heat decay outside voices
- confidence: sure

## The heatmap and idle demos omit history for mix seeking
- where: apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine), apps/stress/src/scenarios/idle.ts:15 (idle)
- scenario: Open either browser demo and try to seek back from the debug panel → neither mix was given the history that CLAUDE.md requires for panel seeking.
- evidence: read
- severity: medium
- size: function
- cause: history omitted from demo mix options
- confidence: sure

## Small heatmaps lose fractional ticks every frame
- where: apps/stress/src/scenarios/heatmap/scenario.ts:47 (advance)
- scenario: Run `stress heatmap --size 0.001` for one 10-second rate cycle → the single cell receives about 400 ticks for the high-rate portion and none for the remaining 200 frames, including a continuous lull of roughly 3.3 seconds when the requested rate stays between 20 and 30 Hz. The documented workload should still generate ticks throughout the low-rate part of the cycle.
- evidence: read
- severity: low
- size: function
- cause: per-frame rounding discards fractional tick budget
- confidence: sure

## The lanes check can miss a disagreement in the final active frame
- where: apps/stress/src/scenarios/heatmap/scenario.ts:130 (twinFindings)
- scenario: Run the heatmap for 30 frames → the comparison checks frame 0 and the fully cooled result at frame 209. An on/off difference after a retarget on frame 29 that disappears by settlement passes despite the documented bit-for-bit agreement.
- evidence: read
- severity: medium
- size: design
- cause: sparse snapshots omit unsampled active outputs
- confidence: sure

## A second heatmap check compares against a different cooldown state
- where: apps/stress/src/scenarios/heatmap/scenario.ts:153 (check)
- scenario: Play the default heatmap and call `check()` twice after the run → the second call multiplies the live heat by 0.97 another 180 times, while the fresh twin cools for only 180 frames. A cell heated near the end can produce a spurious lanes mismatch even when both paths agree.
- evidence: read
- severity: low
- size: function
- cause: validation mutates the live engine without tracking its cooldown
- confidence: sure

## The idle demo renders a constant black square
- where: apps/stress/src/scenarios/idle.ts:31 (idle)
- scenario: Select Idle on the stress page → the scenario exposes one changing number and no draw hook, so the fallback grid takes that number as the minimum on every frame and always maps it to black. The canvas should visibly reflect the looping voice, including when its position changes from the panel.
- evidence: read
- severity: medium
- size: function
- cause: single-value output uses per-frame range normalization
- confidence: sure

## Heatmap cells paint past their grid bounds
- where: apps/stress/src/scenarios/heatmap/view.ts:17 (draw)
- scenario: Draw three cells into a 5 by 5 CSS-pixel canvas at device pixel ratio 2 → the 2 by 2 grid has 2.5 CSS-pixel cells, but the top-right and bottom-left cells each paint 3 CSS pixels in both directions. One physical pixel of color spills into the empty bottom-right slot along both edges.
- evidence: read
- severity: low
- size: line
- cause: rounded-up sizes paired with fractional origins
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 8 findings, files read: 3 -->
