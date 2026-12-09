## Wrapping an append-only log in a record makes baseline storage quadratic
- where: src/engine/mix/debug/outputs.ts:81 (Baseline.push)
- scenario: A driver appends one event per frame to a reused log and returns { events: log } from output(). The checker snapshots the log and keeps the entire copy for each frame, so increasing a long run from 2,400 to 24,000 frames increases retained log entries from about 2.9 million to 288 million. The same log returned directly retains only the last log and the frame lengths.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: append-only compression applies only to the root array
- confidence: sure

## A per-frame sliding lookahead can be mistaken for a cumulative log
- where: src/engine/mix/debug/outputs.ts:146 (rolling)
- scenario: A write-ahead driver reports the samples written this frame on a fixed 16 ms grid, for example [0, 16, 32], [16, 32, 48], [32, 48, 64]. On pause it writes a held value across its window and subsequent paused frames are identical. The overlapping playing windows classify as cumulative, so the checker rejects the allowed first paused write even though these arrays are per-frame output and nothing changes after that write.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: overlapping output values are used to infer cumulative semantics
- confidence: sure

## A one-entry rolling log can emit once on pause without failing
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: A driver exposes its rolling log of the most recent emitted event as a one-entry array. It has emitted a distinct event on each playing frame. A pause bug emits one extra event on the first paused frame and then holds. The ring check refuses length one, and the replacement does not extend the previous array, so the pause check accepts the extra event as its reference.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: a one-entry ring has no overlap from which to infer output semantics
- confidence: sure

## DataView output differences pass transport parity
- where: src/engine/mix/debug/drivercheck.ts:213 (checks.first)
- scenario: Return a DataView over a frame's packed bytes, as the driver snapshot test already does for a shared buffer. If one byte is different on the shared transport, snapshot preserves those bytes, but history.same compares the view's enumerable keys. Both views have zero keys, so transport parity passes. The same blind spot applies to an ArrayBuffer returned directly.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: comparison ignores internal buffer contents
- confidence: sure

## The two-seek check skips the output at the landing point
- where: src/engine/mix/debug/drivercheck.ts:358 (seeksAgain)
- scenario: A restoring driver caches its visual pose. Its seek-back handler restores the old pose but its forward-seek handler leaves that pose in place until the next advancing sync. Scrubbing backward and then forward displays the old pose when the host calls frame() at the destination. The checker syncs to the following frame before reading any output, so it misses the stale pose. If the destination shares its mix time with the last recorded frame, the comparison loop runs zero times.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: comparison starts after the seek destination
- confidence: sure

## A bounded history log can fail the size check during slow-motion warmup
- where: src/engine/mix/debug/drivercheck.ts:306 (checks)
- scenario: Run the existing one-second mix-time retention pattern from drivercheck.test.ts at rate 0.001, a positive slow-motion rate. The warmup cap stops at 18,750 frames, when mix time has advanced only 300 ms. Each of the next 480 frames adds an entry and none expires yet, so the checker flags a log that will stabilize when the configured retention window fills.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: fixed warmup cap assumes a minimum playback rate
- confidence: sure

## An unbounded once-per-second log passes the default size check
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: A driver keeps every emitted sample and emits once per second of normal playback. With the default frame count, the two size samples are 480 frames or 7.68 seconds apart. The log gains seven or eight entries and passes because growth must exceed eight. A driver left playing keeps accumulating samples indefinitely.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: absolute growth tolerance exceeds all growth during the sample window
- confidence: sure

## A factory failure can leave its mix listed in the debugger
- where: src/engine/mix/debug/drivercheck.ts:156 (checkDriver)
- scenario: A scene creates its named mix, then driver attachment throws while wiring the external target. The checker reports the setup failure, but only records a mix after make() returns. A debugger that holds the added registry entry can still see the failed scene, with no gone notification from the checker.
- evidence: read
- severity: low
- fix:
- size: design
- cause: cleanup ownership begins only after scene construction succeeds
- confidence: sure

## Files read

src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 8 findings, files read: 2 -->
