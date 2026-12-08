## The heatmap keeps fading while its mix is paused
- where: apps/stress/src/scenarios/heatmap/scenario.ts:57 (advance)
- scenario: Pause the heatmap mix with its rate at zero while a cell is hot. Frame callbacks keep multiplying the heat and invalidating the color weights, so the color can change at a stationary mix playhead. Heat decay should be driven by blits motion.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: heat decay in frame-loop math
- confidence: sure

## The heatmap's retarget cadence runs on the runner's frame clock
- where: apps/stress/src/scenarios/heatmap/scenario.ts:46 (advance)
- scenario: Play the browser heatmap and halve its mix rate. The ten-second retarget-rate oscillation still completes every 600 callbacks and new retargets still arrive at the old cadence through pause. The cadence should follow the mix playhead.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts
- size: design
- cause: external frame counter drives workload timing
- confidence: sure

## The browser demos advance at the display's refresh rate
- where: apps/stress/src/scenarios/heatmap/scenario.ts:59 (advance), apps/stress/src/scenarios/idle.ts:35 (step)
- scenario: Open the stress page on a 120 Hz display. The page calls step once per animation callback and both scenarios feed sync a fixed 16.67 ms increment, giving the idle loop a roughly half-second wall-clock period. Browser playback should sync with the actual frame timestamp while the CLI can supply simulated timestamps.
- evidence: read
- severity: medium
- fix: apps/stress/src/main.ts, apps/stress/src/scenario.ts, apps/stress/src/run.ts
- size: design
- cause: simulated benchmark time used for browser playback
- confidence: sure

## The heatmap and idle mixes have no history for panel scrubbing
- where: apps/stress/src/scenarios/heatmap/scenario.ts:30 (engine), apps/stress/src/scenarios/idle.ts:16 (idle)
- scenario: Ask the panel to scrub either mix to an earlier frame. Neither mix provides a history tape, so the panel cannot restore earlier playback as CLAUDE.md requires.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: mix constructed without history
- confidence: sure

## The lanes comparison skips transient differences between snapshots
- where: apps/stress/src/scenarios/heatmap/scenario.ts:130 (twinFindings)
- scenario: Run the default 3,600 active frames. A lanes-only discrepancy at frame 3599 can disappear during the 180 quiet frames. The frame-3599 read has no snapshot and the final comparison happens after settling, so check reports agreement even though active output differed.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: sampled comparison followed by a settled-only final comparison
- confidence: sure

## Small heatmaps lose ticks at the low end of the retarget cycle
- where: apps/stress/src/scenarios/heatmap/scenario.ts:47 (advance)
- scenario: Run heatmap with the accepted `--size 0.001` to get one cell. Around the trough of the workload cycle, every frame below 30 Hz rounds to zero ticks, so the sole cell gets no retargets for roughly 3.3 seconds each cycle rather than receiving the documented 20–30 ticks per second.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: per-frame rounding discards fractional ticks
- confidence: sure

## Checking a heatmap twice can report a false lanes mismatch
- where: apps/stress/src/scenarios/heatmap/scenario.ts:153 (check)
- scenario: Step and read a run with warmed cells, then call check twice with no intervening steps. The second check decays the same live cells for another 180 frames, but the fresh twin replays only one quiet period. The heat arrays now describe different workloads and can disagree even when both lane modes compute the same values.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: the check mutates live state without tracking the quiet period
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 7 findings, files read: 3 -->
