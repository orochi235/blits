## Heatmap charges lane-check snapshot work to benchmark read time
- where: apps/stress/src/scenarios/heatmap/scenario.ts:168 (heatmap)
- scenario: Run the documented headless heatmap at size 5. On sampled frames, `play` stops the read timer only after `snap` allocates and copies 30,000 doubles. At frame 1920 it also measures the first snapshot pruning pass. This can inflate reported read maxima and percentiles with comparison bookkeeping. `play` already calls `verify` outside both timers for this kind of work.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot capture runs inside the timed read callback
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 1 findings, files read: 3 -->
