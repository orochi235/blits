## Heatmap cooling continues while the mix is paused
- where: apps/stress/src/scenarios/heatmap/scenario.ts:57 (advance)
- scenario: Pause the heatmap mix after a burst → every browser frame still multiplies heat by 0.97 and touches all band weights, so the cells cool in the paused pose. Cooling should follow mix time as required by CLAUDE.md.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame-loop decay applied to external weight inputs
- confidence: sure

## Heatmap tick modulation follows the frame counter instead of mix time
- where: apps/stress/src/scenarios/heatmap/scenario.ts:46 (advance)
- scenario: Pause the heatmap or change the mix rate → the externally computed 10-second tick cycle and seeded retarget stream keep advancing by the same amount per frame. The demo's time-dependent workload should follow its blits clock.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: tick scheduler driven by an independent frame counter
- confidence: sure

## Browser playback advances both scenarios by refresh count
- where: apps/stress/src/scenarios/idle.ts:35 (step)
- scenario: Open the idle demo on a 120 Hz display → its 1,000 ms voice completes a loop in about half a wall-clock second. The browser passes a frame counter, and both scenarios convert that counter to fixed 60 Hz timestamps. The browser demo should sync to the frame timestamp while the headless runner keeps its documented synthetic clock.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/heatmap/scenario.ts, apps/stress/src/main.ts, apps/stress/src/scenario.ts
- size: design
- cause: synthetic runner timestamps also used for browser playback
- confidence: sure

## The scenario mixes omit history for panel seeking
- where: apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine)
- scenario: Seek back after the heatmap has retargeted cells or idle has played through a loop → neither mix requests history, so seeking depends on a host installing a history fallback. The scenario mixes should explicitly retain history for seeking as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/idle.ts
- size: line
- cause: missing mix history options
- confidence: sure

## Small heatmap runs lose ticks through per-frame rounding
- where: apps/stress/src/scenarios/heatmap/scenario.ts:47 (advance)
- scenario: Run heatmap with the accepted CLI size 0.001 for several seconds → the one cell has a positive nominal rate throughout, but gets zero ticks on every frame below 30 Hz and one tick on every frame at or above 30 Hz. Fractional ticks should carry across frames so the load follows the documented 20–60 Hz rate.
- evidence: read
- severity: low
- fix:
- size: function
- cause: discarded fractional tick budget
- confidence: sure

## Checking the same heatmap twice can report a false lanes mismatch
- where: apps/stress/src/scenarios/heatmap/scenario.ts:155 (check)
- scenario: Finish a run with a recently heated cell and call check twice → the second call cools the live cell for 180 more iterations while the new twin still cools for exactly 180. The final color comparison can report a lanes mismatch even when both lanes modes agree for the same workload. Rechecking the same run should preserve the result.
- evidence: read
- severity: low
- fix:
- size: function
- cause: check mutates live state without updating the replay boundary
- confidence: sure

## Settlement failures give the wrong time since the cell's last tick
- where: apps/stress/src/scenarios/heatmap/scenario.ts:102 (settled)
- scenario: A cell was last retargeted ten frames before workload shutdown and fails to settle → the diagnostic says its read was 180 frames after its last tick, although it was 190 frames later. The reported interval should refer to the workload cutoff or use the cell's actual last tick.
- evidence: read
- severity: low
- fix:
- size: line
- cause: global quiet interval labeled as cell-specific elapsed time
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 7 findings, files read: 3 -->
