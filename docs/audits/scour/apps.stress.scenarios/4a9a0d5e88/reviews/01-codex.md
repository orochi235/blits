## Heatmap hand-animates the heat fade and workload cycle from frame numbers
- where: apps/stress/src/scenarios/heatmap/scenario.ts:46 (advance)
- scenario: Run the browser heatmap through a burst and let a cell cool. The workload rate uses a sine of the harness frame number and the displayed heat fades by multiplying by 0.97 on every step. Both keep evolving with harness steps even when mix time is paused. CLAUDE.md requires the mix clock to drive demo timing and voices to drive motion and fades.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts if the browser needs to pass a clock distinct from its simulated benchmark frame
- size: design
- cause: animation state driven by the harness frame loop
- confidence: sure

## Heatmap stops retargeting at the low end of its supported size range
- where: apps/stress/src/scenarios/heatmap/scenario.ts:47 (advance)
- scenario: Run with size 0.001, which creates one cell. At the advertised 20 Hz trough the tick budget is one third per frame, so every frame rounds down to zero and the cell receives no retargets through that part of the cycle. Carry fractional ticks across frames to preserve the configured rate.
- evidence: read
- severity: medium
- size: function
- cause: per-frame rounding discards fractional tick budget
- confidence: sure

## Heatmap's first check leaves its clock ahead of subsequent checks and steps
- where: apps/stress/src/scenarios/heatmap/scenario.ts:155 (check)
- scenario: Play through frame 299 and call check twice. The first call syncs the live mix through frame 479 but leaves frame at 299. The next check starts by syncing frame 300, which Mix.sync rejects as a backwards host timestamp. The first check also leaves a subsequent step(300) in the same state. Run the quiet tail without advancing the live clock exposed to callers.
- evidence: read
- severity: medium
- fix: apps/stress/test/heatmap.test.ts
- size: design
- cause: verification advances shared live state
- confidence: sure

## Heatmap's lane check can miss a divergence between saved frames
- where: apps/stress/src/scenarios/heatmap/scenario.ts:130 (twinFindings)
- scenario: During a normal headless run, if the lane path returns a different color or value at frame 31 and agrees again by frame 60, the check never compares frame 31. It starts with a 30-frame stride and discards additional snapshots as the run grows. The check can return no failure despite a transient violation of the documented bit-for-bit agreement.
- evidence: read
- severity: medium
- size: design
- cause: sparse checkpoints stand in for a full parity check
- confidence: sure

## Heatmap cannot provide panel scrubbing without mix history
- where: apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine)
- scenario: Try to rewind the browser heatmap through the panel. The named mix is created without history, so the panel has no tape for restoring earlier retargeted states. CLAUDE.md requires demo mixes to support panel seeking.
- evidence: read
- severity: medium
- size: design
- cause: mix history omitted and displayed heat kept outside the mix
- confidence: sure

## Heatmap fills spill into empty tiles at fractional row boundaries
- where: apps/stress/src/scenarios/heatmap/view.ts:17 (draw)
- scenario: Draw 101 cells on a 500 × 497 canvas. The grid has 11 columns and 10 rows, with 49.7 units per row. Row nine ends at 447.3, but its rectangles end at 447.6 because their heights round up to 50. Row ten only paints two cells, leaving a strip of row nine's colors across its empty tiles. Use shared boundaries for each rectangle's origin and extent.
- evidence: read
- severity: low
- size: line
- cause: rounded extents with unrounded origins
- confidence: sure

## Idle cannot provide panel scrubbing without mix history
- where: apps/stress/src/scenarios/idle.ts:15 (idle)
- scenario: Try to rewind the browser idle loop through the panel. The mix has a name but no history tape to seek through, contrary to the demo rules in CLAUDE.md.
- evidence: read
- severity: low
- size: line
- cause: mix history omitted
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 7 findings, files read: 3 -->
