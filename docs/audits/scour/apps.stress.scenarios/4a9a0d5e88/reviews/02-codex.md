## Heatmap colors cool in the frame loop while the mix is paused
- where: apps/stress/src/scenarios/heatmap/scenario.ts:57 (engine.advance)
- scenario: Pause the heatmap mix while cells are hot and let the browser keep stepping. The external heat array still decays by 3% per step, new ticks still add heat, and the weights are invalidated, so the colors can change while mix time is stopped. The demo's heat animation should follow blits voice time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: heat envelopes live in frame-loop arithmetic
- confidence: sure

## The heatmap tick-rate cycle follows frame count instead of mix time
- where: apps/stress/src/scenarios/heatmap/scenario.ts:46 (engine.advance)
- scenario: Change the mix rate to half speed during a heatmap run. The workload's 10-second rate cycle and per-frame tick budget keep following unscaled frame time, so the workload advances out of step with the animation. The demo's workload timing should follow the mix clock.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: tick scheduling uses an independent frame clock
- confidence: sure

## The heatmap mix omits the history needed for panel scrubbing
- where: apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine)
- scenario: Select the heatmap in the stress page and try to scrub a mix that has only been initialized with its scenario options. It supplies no history or tape, so the scenario provides no recorded state for a seek. The repo requires demo mixes to supply history for the panel.
- evidence: read
- severity: low
- fix:
- size: design
- cause: history missing from mix options
- confidence: sure

## The idle demo mix omits the history needed for panel scrubbing
- where: apps/stress/src/scenarios/idle.ts:15 (idle)
- scenario: Select idle in the stress page and try to seek its looping voice using the mix timeline. The mix options supply no history or tape, so the scenario provides no recorded state for a seek. The repo requires demo mixes to supply history for the panel.
- evidence: read
- severity: low
- fix:
- size: line
- cause: history missing from mix options
- confidence: sure

## Fractional heatmap tiles paint into adjacent or empty cells
- where: apps/stress/src/scenarios/heatmap/view.ts:17 (draw)
- scenario: Draw five cells on a 100 by 100 canvas. The layout is three columns by two rows, and the second row's last occupied cell starts at x=33⅓ and is painted 34 pixels wide. It extends past x=66⅔ into the unoccupied sixth cell. Tile edges should meet at the same boundaries.
- evidence: read
- severity: low
- fix:
- size: function
- cause: only rectangle extents are rounded
- confidence: sure

## Running the heatmap check twice can falsely report a lanes mismatch
- where: apps/stress/src/scenarios/heatmap/scenario.ts:155 (heatmap.check)
- scenario: Finish an ordinary run with some nonzero heat and call check twice. Each call applies 180 more heat-decay steps to the live engine, but each fresh twin only applies 180 total. The second call compares different workload states at the same reported frame and can report a lanes failure even if both paths agree.
- evidence: read
- severity: low
- fix:
- size: function
- cause: check mutates live state without advancing its frame cursor
- confidence: sure

## Per-frame rounding distorts the tick rate for small heatmaps
- where: apps/stress/src/scenarios/heatmap/scenario.ts:47 (engine.advance)
- scenario: Run heatmap with the accepted CLI setting --size 0.001. Its one cell gets zero ticks whenever the requested rate falls below 30 Hz and one tick per frame whenever it reaches 30 Hz. The advertised 20–60 Hz workload instead alternates between 0 and 60 Hz. Fractional ticks should carry across frames.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fractional tick budgets discarded each frame
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts
<!-- done: 7 findings, files read: 3 -->
