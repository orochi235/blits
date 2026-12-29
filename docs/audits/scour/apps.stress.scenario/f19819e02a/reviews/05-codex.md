## The step contract promises a sync on frames that intentionally skip or offset it
- where: apps/stress/src/scenario.ts:17 (Scenario.step)
- scenario: Run the registered timeline through a scripted scrub or kiosk through a simulated sleep. Timeline seeks and skips sync while scrubbing, and kiosk adds a host-time gap to subsequent sync timestamps. The interface tells scenario authors that each step syncs at exactly f * frameMs, which would erase these workloads if followed. It should describe frame ordering and nominal cadence separately from scenario-specific clock operations.
- evidence: read
- severity: low
- fix: apps/stress/src/scenario.ts
- size: line
- cause: workload-specific sync policy documented as a shared invariant
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/known.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts
<!-- done: 1 findings, files read: 5 -->
