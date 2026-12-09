## The retention check reports a bounded log as growing at a slow playback rate
- where: src/engine/mix/debug/drivercheck.ts:307 (checks)
- scenario: Run the rolling history log pattern from the conformance test at rate 0.001 for its default 240 frames, keeping one entry per frame and pruning to the supplied history window. The 18,750-frame warmup advances only 300 ms of the one-second window. The next 480 frames add 480 entries and the checker reports growth even though the log levels off when the window fills. Slow playback is covered by the drivers guide's any-rate rule.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the frame cap ends warmup before the retention window has filled
- confidence: sure

## The retention check misses a log that grows by one entry per second
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: Use the existing driver test's unbounded log pattern, but record one entry each second of mix time at rate 1, as a driver might record periodic samples. With the default frames, the two size samples are 7.68 seconds apart and differ by at most eight entries. The checker returns no retention problem even though the log grows forever.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a fixed growth allowance swallows sustained low-frequency growth
- confidence: sure

## A forward seek into a paused tail can leave the two-seek check with no comparisons
- where: src/engine/mix/debug/drivercheck.ts:355 (seeksAgain)
- scenario: A restoring scene ramps its mix to zero before the three-quarter point and stays paused through the last recorded frame. Seeking forward to the three-quarter point by time selects the last frame at that same time, which is the last frame of the run. The comparison starts one frame later and never calls the driver. A driver that loses state when two seek notifications arrive between frames can therefore pass the check intended to exercise that sequence.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the replay comparison assumes a recorded frame remains after a time seek
- confidence: sure

## The checker leaves Rapier worlds allocated after it finishes
- where: src/engine/mix/debug/drivercheck.ts:167 (checkDriver)
- scenario: Run packages/rapier/test/conformance.test.ts, whose scene creates a physics simulation for each run. The checker calls only the mix's close method, which unregisters the mix. The simulation's close method is never called, so it never explicitly frees its remaining Rapier worlds or removes its seek listener. DriverRun supplies no teardown hook for the scene to release those resources when the checker finishes.
- evidence: read
- severity: medium
- fix: packages/rapier/test/conformance.test.ts
- size: design
- cause: the checker can close a mix but cannot close the driver that owns it
- confidence: sure

## The rebase check skips an extra emission that occurs only on the first sync
- where: src/engine/mix/debug/drivercheck.ts:263 (checks)
- scenario: A driver retains just its most recent emitted sample and otherwise emits only when the mix advances. A bug emits an extra sample on the first sync after the 5-second hidden-tab gap, with no advancement. The next advancing sync replaces that sample with the normal one. The checker discards the first output and the rest match, so it misses the extra emission.
- evidence: read
- severity: low
- fix:
- size: design
- cause: the first rebase output is discarded for both per-frame and cumulative outputs
- confidence: sure

## Different bytes in a DataView pass the driver comparison
- where: src/engine/mix/debug/drivercheck.ts:213 (checks.first)
- scenario: Use the DataView output shape exercised in the snapshot tests to expose a packed result. The standalone driver writes byte 1 and the transport driver writes byte 2 into the view. Snapshots isolate the bytes, but same compares enumerable keys and a DataView has none, so the checker reports no difference. A bare buffer has the same problem.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: the output comparator ignores bytes stored outside enumerable properties
- confidence: sure

## A sliding write-ahead preview is mistaken for a cumulative log
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: Use the tone conformance test's per-write output form with two adjacent grid samples per advancing frame, such as [0, 1], [1, 2], [2, 3], and return [] when paused because there are no samples to write. The solo run passes the rolling-log heuristic. The checker compares the first empty paused result with the two values from the final advancing frame and reports an emission even though the driver wrote nothing.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: adjacent overlap is used to infer whether output represents a log or a per-frame write
- confidence: sure

## A one-entry rolling log can emit once on pause without being flagged
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: Configure the bounded-log driver pattern from the tests to retain only the latest event. If a bug replaces that event once on the first paused frame and then stays quiet, the standalone outputs never qualify as a rolling log, and the replacement does not append. The pause check adopts the erroneous replacement as the reference and passes.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: rolling-log detection requires a retained overlap
- confidence: sure

## Wrapping a cumulative log in an output record restores quadratic retention
- where: src/engine/mix/debug/outputs.ts:83 (Baseline.push)
- scenario: Return the tests' nested output shape { events: log } with one new plain event record per frame. At 10,000 frames the baseline retains about 50 million cloned event records. The same log returned as an array gets compacted. The wrapped output can exhaust the test process before it reaches the transport comparison.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: prefix compaction only handles top-level arrays
- confidence: sure

## A mismatch between an unavailable number and null is printed as two identical values
- where: src/engine/mix/debug/outputs.ts:55 (show)
- scenario: A driver uses NaN for an unavailable reading, as in the existing checker tests, while its transport path returns null. The comparison correctly detects the mismatch but the diagnostic prints "null" for both values because JSON.stringify converts NaN to null.
- evidence: read
- severity: low
- fix:
- size: line
- cause: JSON serialization conflates non-finite numbers with null
- confidence: sure

## Files read

src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 10 findings, files read: 2 -->
