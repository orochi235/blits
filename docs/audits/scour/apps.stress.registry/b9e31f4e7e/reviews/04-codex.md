## Timeline and rig accept workload sizes they cannot allocate
- where: apps/stress/src/registry.ts:52 (scenarios)
- scenario: A caller scaling the benchmarks can pass `timeline --size 10000 --frames 1` or `rig --size 10000 --frames 1`. The registry approves both sizes and the browser uses the same validation. Timeline then tries to construct 3 million clips and their patches and voices, and rig constructs 2 million bones and their output buffers, all up front. These requests can exhaust the process or tab before the first frame, even though the runner has a size preflight intended to refuse workloads that cannot be made.
- evidence: read
- severity: medium
- fix: apps/stress/src/scenarios/timeline/build.ts, apps/stress/src/scenarios/rig/scenario.ts
- size: function
- cause: missing upper bounds for allocation-backed workload sizes
- confidence: likely

## The recorder counts UTF-8 bytes but can write a different encoding
- where: apps/stress/src/records.ts:31 (createRecorder)
- scenario: Pass a file WriteStream with `encoding: 'utf16le'`, a 100-byte cap, and six writes of `{ f: 0, step: 1, read: 1 }` with their frame numbers. The recorder accepts the stream as a Writable and counts each 26-byte UTF-8 line as 26 bytes, while each actual line takes 52 bytes. It accepts two lines before capping, so even before adding the marker it has written 104 bytes.
- evidence: read
- severity: low
- fix:
- size: line
- cause: implicit stream encoding differs from the byte accounting encoding
- confidence: sure

## A capture that fits under the byte cap can lose its final record
- where: apps/stress/src/records.ts:32 (createRecorder)
- scenario: When the last frame's record brings a capture to 10 bytes below the cap, the line fits and no further records will follow. The recorder still drops it and writes a cap marker because it reserves 28 bytes for a marker on every write. The resulting digest reports a capped capture and omits the final timing even though the complete capture fit.
- evidence: read
- severity: low
- fix:
- size: design
- cause: reserving marker space forces truncation before knowing whether another record will arrive
- confidence: sure

## Destroying a stream without a close event leaves the recorder waiting
- where: apps/stress/src/records.ts:22 (createRecorder)
- scenario: Create the recorder with a file WriteStream configured with `emitClose: false`, then cancel the output with `out.destroy()` before it finishes and call `recorder.end()`. The stream emits no finish, close, or error in that sequence. The recorder skips calling end on the destroyed stream and waits on the existing finished promise, which never settles. A pending backpressure wait depends on the same promise and also stays pending.
- evidence: read
- severity: low
- fix:
- size: design
- cause: cancellation depends on stream events that a supported stream option suppresses
- confidence: sure

## Files read

apps/stress/src/cli.ts
apps/stress/src/grid.ts
apps/stress/src/records.ts
apps/stress/src/registry.ts
apps/stress/src/rng.ts
apps/stress/src/scenario.ts

<!-- done: 4 findings, files read: 6 -->
