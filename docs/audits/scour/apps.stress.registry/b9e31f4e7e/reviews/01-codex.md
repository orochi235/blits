## Timeline size validation accepts workloads that cannot be constructed
- where: apps/stress/src/registry.ts:52 (scenarios.timeline)
- scenario: Run `stress timeline --size 20000000 --frames 1`. The registry accepts the size and the runner claims and prunes captures before the timeline builder tries to allocate six billion clip entries and throws an invalid array length error. The registry should reject an unconstructible size before capture setup, as it does for heatmap and deck.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/timeline/build.ts
- size: function
- cause: missing workload limit
- confidence: sure

## Rig size validation accepts workloads that cannot be constructed
- where: apps/stress/src/registry.ts:76 (scenarios.rig)
- scenario: Run `stress rig --size 22000000 --frames 1`. The registry accepts the size and the runner claims and prunes captures before the rig builder tries to allocate 4.4 billion bone entries and throws an invalid array length error. The registry should reject an unconstructible size before capture setup.
- evidence: read
- severity: low
- fix: apps/stress/src/scenarios/rig/scenario.ts
- size: function
- cause: missing workload limit
- confidence: sure

## The recorder can emit a cap marker before writing any record that fits
- where: apps/stress/src/records.ts:32 (createRecorder.write)
- scenario: Use the writable sink and small-cap pattern from `apps/stress/test/records.test.ts` with a 30-byte cap and write `{ f: 0 }`, then `{ f: 1 }`. The recorder writes only `{"capped":0}`. Both eight-byte lines and even a 13-byte marker for frame 2 could fit within 30 bytes. Reserving space for a 16-digit frame number drops ordinary single-digit records that fit with the marker.
- evidence: read
- severity: low
- fix: 
- size: function
- cause: fixed maximum-width marker reservation
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 3 findings, files read: 6 -->
