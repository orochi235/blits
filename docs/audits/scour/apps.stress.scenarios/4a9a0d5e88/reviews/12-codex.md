## Heatmap read timings include lane-verification snapshot copies
- where: apps/stress/src/scenarios/heatmap/scenario.ts:168 (read)
- scenario: A default headless heatmap run samples frame 0 and every 30th frame until the stride grows. On those frames, the recorded read time includes allocating and copying the lane comparison snapshot, 240 KB at the default size. The measured read should end after writing the caller's output, with snapshot capture outside the measurement through the scenario's verification hook.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/heatmap/scenario.ts
- size: function
- cause: snapshot capture is inside the timed read
- confidence: sure

## Files read

apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 1 findings, files read: 3 -->
