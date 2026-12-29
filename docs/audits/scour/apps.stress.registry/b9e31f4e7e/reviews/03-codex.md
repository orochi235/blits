## Rig and timeline accept sizes their builders cannot allocate
- where: apps/stress/src/registry.ts:17 (sizeFault)
- scenario: Run `stress rig --size 100000000 --frames 1` or `stress timeline --size 100000000 --frames 1`. Both entries omit `maxSize`, so the CLI accepts the size and starts a capture. The builders then request JavaScript arrays of 20 billion bones or 30 billion clips and throw `RangeError: Invalid array length`. The registry should reject sizes beyond the builders' supported limits before the runner creates a capture, as it does for the other capped workloads.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing workload size limits
- confidence: sure

## An oversized marker reservation can discard the only record in a capture
- where: apps/stress/src/records.ts:32 (createRecorder)
- scenario: Use an ordinary writable with a 24-byte cap, call `write({ f: 0 }, 0)`, then `end()`. The 8-byte frame and 13-byte frame-0 marker would both fit. Reserving room for a maximum-safe-integer marker makes the recorder discard the frame and emit only the cap marker. The capture should retain the record when the record and required marker room fit.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed worst-case marker reservation
- confidence: sure

## A recorder can hang when its writable is destroyed with close events disabled
- where: apps/stress/src/records.ts:22 (createRecorder)
- scenario: Use the blocked writable from the recorder's premature-close test with the supported `emitClose: false` option. Write a record over the high-water mark, call `drain()`, then destroy the writable without an error. The sink emits neither `drain`, `finish`, `close`, nor `error`. The completion observer cannot abort the pending drain wait, so it hangs and `end()` also waits indefinitely. The recorder needs a stream contract or termination mechanism that lets waiters settle after destruction.
- evidence: read
- severity: low
- fix:
- size: design
- cause: termination depends on an optional close event
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 3 findings, files read: 6 -->
