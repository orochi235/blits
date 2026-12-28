## The drift checkpoint bypasses the wall output the benchmark reads
- where: apps/stress/src/scenarios/kiosk/scenario.ts:83 (drift)
- scenario: Run `npm run stress -- kiosk --size 0.05` with lanes enabled. At frame 3100 the runner has just called `read`, which emits the wall's gain and tint through `m.pull`. The drift check discards those results and probes each sampled tile individually. A stale or misindexed column in that bulk read can give a wrong wall pose while the checkpoint passes. The check should compare the sampled wall rows from the bulk read with the fresh reference.
- evidence: read
- severity: medium
- fix: none outside where
- size: function
- cause: oracle reads a different output path
- confidence: sure

## Files read

apps/stress/src/scenarios/kiosk/pattern.ts
apps/stress/src/scenarios/kiosk/scenario.ts
apps/stress/src/scenarios/kiosk/view.ts

<!-- done: 1 findings, files read: 3 -->
