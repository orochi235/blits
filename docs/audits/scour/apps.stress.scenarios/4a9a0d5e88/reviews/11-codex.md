## Heatmap read timings include lane-check snapshot allocation
- where: apps/stress/src/scenarios/heatmap/scenario.ts:168 (heatmap read)
- scenario: Run the documented heatmap workload headless with its default size of 5 → on sampled frames, read allocates and copies a 240,000-byte snapshot before play.ts stops the read timer. Those frames report the cost of the correctness checker as part of the read, including in readMax for aggregate windows. The Scenario.verify hook runs outside the timer and should capture the just-read frame there.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshot capture runs inside the timed read
- confidence: sure

## Files read
apps/stress/src/scenarios/heatmap/scenario.ts
apps/stress/src/scenarios/heatmap/view.ts
apps/stress/src/scenarios/idle.ts

<!-- done: 1 findings, files read: 3 -->
