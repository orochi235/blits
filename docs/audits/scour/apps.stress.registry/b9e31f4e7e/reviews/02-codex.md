## The idle benchmark accepts workload sizes it ignores
- where: apps/stress/src/registry.ts:31 (scenarios.idle)
- scenario: Run `npm run stress -- idle --size 2`. The registry accepts the size and the capture identifies the run as size 2, but the idle factory always creates one dot and one looping voice, just as at size 1. A fixed-load scenario should refuse a size that would mislabel the capture.
- evidence: read
- severity: low
- fix: apps/stress/src/scenario.ts
- size: design
- cause: fixed workload registered as scalable
- confidence: sure

## An asynchronous verifier can finish after the benchmark has reported success
- where: apps/stress/src/scenario.ts:25 (Scenario.verify)
- scenario: Add a scenario as described in apps/stress/README.md and implement `async verify(f)` to check a frame against an oracle across an asynchronous boundary. TypeScript accepts it as a void-returning method. Both runners discard the result, so the next frame can overwrite the state being checked and the headless runner can write findings before the verification finishes. A rejected verifier promise also bypasses the runner's failure handling.
- evidence: read
- severity: medium
- fix: apps/stress/src/play.ts, apps/stress/src/main.ts
- size: design
- cause: void callback return type permits promises that runners discard
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 2 findings, files read: 6 -->
