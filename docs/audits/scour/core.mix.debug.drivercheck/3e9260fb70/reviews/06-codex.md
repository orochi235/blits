## Non-restoring drivers skip the draw at the seek destination
- where: src/engine/mix/debug/drivercheck.ts:246 (checks)
- scenario: Use the non-restoring driver's throw-after-seek test, but throw only if the first frame after onSeek draws at the time the seek landed on. DriverRun documents that a scrubbing host calls frame() immediately after seeking. The checker syncs to the following frame first, so it never exercises that draw and reports success despite the throw a scrubbing host would see.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: draw at the destination gated on output restoration
- confidence: sure

## The size check reports a bounded log as growing before it fills
- where: src/engine/mix/debug/drivercheck.ts:272 (checks)
- scenario: Change the bounded case in the size-window test from a limit of 8 to 30 one-second samples. The default run reads 3, 11 and 19 and reports continued growth, even though this log stops growing at 30. The warmup covers the checker's one-second history, which need not be the driver's retention period. The same sampling assumption also misses an unbounded log that appends every ten seconds, since it reads 0, 1 and 1.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fixed observation windows treated as evidence of long-term growth
- confidence: sure

## A difference in own output fields is rendered as identical values
- where: src/engine/mix/debug/outputs.ts:57 (show)
- scenario: The conformance test for different own fields gives the standalone driver {x: undefined} and the shared driver {y: undefined}. The checker detects the difference but reports "it puts out {} at frame 0, where {} alone" because JSON.stringify omits both fields. The report should show the fields that make the outputs different.
- evidence: read
- severity: low
- fix:
- size: function
- cause: JSON rendering omits enumerable fields with undefined values
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 3 findings, files read: 5 -->
