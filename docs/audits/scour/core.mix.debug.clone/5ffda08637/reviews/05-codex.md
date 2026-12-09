## A sampled object can retain live shared-memory bytes
- where: src/engine/mix/debug/clone.ts:189 (copySample)
- scenario: A patch returns a channel value containing a Uint8Array over a SharedArrayBuffer, for example { bytes: view }. The sample stores a cloned object whose view still shares the patch's buffer. Editing the original bytes changes the kept sample. Returning the view directly takes viewCopy and keeps independent bytes.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: nested shared buffers bypass the independent view copy
- confidence: sure

## Watched poses can change after the probe that recorded them
- where: src/engine/mix/debug/frame.ts:24 (copyPose)
- scenario: A watched patch exposes a Uint8Array backed by shared memory in its pose. Updating the bytes after probe and before the next sync changes the previously recorded pose. With two watchers, the first can also mutate those bytes and change what the second receives because each clone has the same shared storage.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: native shared-memory semantics survive pose snapshots
- confidence: sure

## The rebase check ignores output emitted on the held frame
- where: src/engine/mix/debug/drivercheck.ts:263 (checks)
- scenario: A frame-local driver flushes a queued message when it sees the large host-time gap after a rebase, then emits the same per-frame output as the straight run once the clock advances. The checker discards the only frame containing the extra message and reports no rebase problem.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: the held frame has no output comparison
- confidence: sure

## The double-seek check misses stale output at the destination
- where: src/engine/mix/debug/drivercheck.ts:355 (seeksAgain)
- scenario: A restoring driver displays the last running pose on the first frame drawn immediately after two seeks and refreshes it when the mix clock advances. A host scrubbing as DriverRun.output documents sees a stale pose. The checker calls frame only after the next sync, when the pose is correct again.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: the read at the seek destination is skipped
- confidence: sure

## Slow playback can fail the size check while a bounded history is filling
- where: src/engine/mix/debug/drivercheck.ts:310 (checks)
- scenario: Use the test driver's one-second rolling list of frame times at rate 0.001 with the default frame count. The warmup cap stops after 300 ms of mix time. The next 480 frames add 480 entries and the checker reports growth, even though the list stops growing after one second of mix time.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: measurement starts before the mix-time window fills
- confidence: sure

## A driver can retain one entry every second forever and pass the size check
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: At normal speed with the default 240 frames, a driver keeps one record for every elapsed mix-time second forever. The two size readings are 7.68 seconds apart, so they differ by at most eight even though the count never levels off.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: a fixed growth allowance hides steady growth below the sampling threshold
- confidence: sure

## Per-frame sliding windows can be mistaken for a cumulative log
- where: src/engine/mix/debug/outputs.ts:126 (hasRing)
- scenario: A driver publishes a frame-local pair of consecutive samples, such as [0, 1], [1, 2], [2, 3], and returns [] on frames when rate is zero because it publishes no samples then. Two overlaps classify the pairs as a rolling log, so the checker reports the first empty paused frame as unexpected output.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts, src/engine/mix/debug/outputs.ts
- size: design
- cause: sampled array overlap is used to infer the output contract
- confidence: sure

## A growing log inside an output record still uses quadratic baseline memory
- where: src/engine/mix/debug/outputs.ts:88 (Baseline.push)
- scenario: A driver reports { events } with one new plain record appended per frame for 10,000 frames. The first snapshot immediately selects whole because the output is an object. The baseline retains roughly 50 million event copies instead of sharing the unchanged prefixes, which can exhaust the test process heap.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: design
- cause: prefix storage only applies to top-level arrays
- confidence: sure

## Driver output comparisons ignore the bytes of a DataView
- where: src/engine/mix/debug/drivercheck.ts:213 (checks)
- scenario: A driver returns a DataView over a binary output packet, as the snapshot tests already exercise. The standalone and shared runs write different bytes. The snapshots preserve the bytes, but same compares enumerable keys and treats both views as equal, so the transport discrepancy passes.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts, src/engine/mix/debug/drivercheck.ts
- size: design
- cause: the plain-record comparator sees no DataView byte keys
- confidence: sure

## The driver checker cannot release the Rapier worlds it makes
- where: src/engine/mix/debug/drivercheck.ts:167 (checkDriver)
- scenario: Run packages/rapier/test/conformance.test.ts. Each scene allocates Rapier worlds, and only sim.close() frees all of them. The conformance scene returns sim.mix and no teardown because DriverRun has no teardown hook. The checker's finally calls Mix.close(), which unlists the mix without freeing its driver's worlds. Native allocations remain after repeated checks.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts, packages/rapier/test/conformance.test.ts
- size: design
- cause: run cleanup covers the mix registry but lacks driver teardown
- confidence: sure

## A stopped watcher can still receive a queued frame
- where: src/engine/mix/debug/frame.ts:43 (FrameDelivery.send)
- scenario: Watcher A advances and probes the mix reentrantly, then syncs again to queue the next frame. A then calls B's stop function. The queued frame still invokes B because FrameDelivery captured the callback before B unsubscribed. B receives a new frame after stopping.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts, src/engine/mix/debug/tap.ts
- size: function
- cause: the delivery backlog captures callbacks without tracking subscription lifetime
- confidence: sure

## Copying a pose can split a reference shared with an Error cause
- where: src/engine/mix/debug/clone.ts:125 (copied)
- scenario: A pose or sampled value reports { detail, error: new Error('failed', { cause: detail }) } so a consumer can match the error to its detail record. The loose copy handles detail with the scratch graph and Error with a separate native clone, producing two detail objects where the source has one.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: design
- cause: native subtree cloning loses links into the scratch graph
- confidence: sure

## Copying a resizable buffer before its view freezes the view's length
- where: src/engine/mix/debug/clone.ts:258 (clonedView)
- scenario: A watched pose contains { buffer, bytes: new Uint8Array(buffer) } with a resizable buffer. The buffer is copied first. The view is then created over that copy with an explicit length, so growing the copied buffer leaves the cloned view at its original length. Listing the view first takes the native paired clone and preserves length tracking.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: design
- cause: rebuilding a view on a known buffer always supplies a fixed length
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/outputs.ts

<!-- done: 13 findings, files read: 4 -->
