## Per-frame arrays that overlap look like cumulative logs to the pause check
- where: src/engine/mix/debug/drivercheck.ts:240 (checks)
- scenario: A driver returns the pair of consecutive mix times sampled by each frame. Playing yields pairs such as [16, 32], [32, 48], [48, 64]. Pausing at 64 legitimately yields [64, 64] on the first and every subsequent paused frame, but the checker compares the first paused pair to [48, 64] and reports a failure because the playing pairs resemble a rolling log.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: design
- cause: infers output semantics from overlapping arrays
- confidence: sure

## The pause check misses a one-shot emission to a one-slot rolling log
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: Use the rolling-log test scene with capacity one instead of five, as when keeping only the last emitted event. On the first paused frame the faulty driver replaces the stored event with a new one and on later paused frames holds it. The ring test excludes length one and the replacement does not append, so the checker accepts the new event as its paused baseline.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: treats a one-slot log as per-frame output
- confidence: sure

## A nested cumulative log retains a full snapshot for every frame
- where: src/engine/mix/debug/outputs.ts:87 (Baseline.push)
- scenario: Use the tested nested output convention {events: log} with an unbounded cumulative event log, and ask to check 10,000 frames with one event each. The baseline holds about 50 million cloned event entries. The same log returned directly takes linear retained space, while wrapping it in an object can exhaust the test process heap.
- evidence: read
- severity: medium
- size: design
- cause: compression only recognizes top-level arrays
- confidence: sure

## Clearing a cumulative log expands all earlier frames into separate arrays
- where: src/engine/mix/debug/outputs.ts:88 (Baseline.push)
- scenario: A scene appends one event per frame until it clears the log at the end of a 10,000-frame round. The growing prefix fits in one retained array until the clear, when the checker allocates copies of every earlier prefix and retains about 50 million array slots. A single late clear can exhaust the test process heap even though all preceding outputs were already represented compactly.
- evidence: read
- severity: medium
- size: design
- cause: eagerly expands the compressed prefix on the first divergence
- confidence: sure

## Different DataView bytes pass the shared transport comparison
- where: src/engine/mix/debug/drivercheck.ts:213 (checks, first)
- scenario: Following the snapshot test's binary-output example, a driver returns a DataView over its output buffer. Its standalone path writes byte 1 and its shared path writes byte 2 at the same offset. Snapshots preserve the bytes, but same only compares enumerable own keys and both views have none, so the shared transport check accepts different output.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: design
- cause: the output comparator does not inspect binary views
- confidence: sure

## The two-seek check skips the frame the forward seek lands on
- where: src/engine/mix/debug/drivercheck.ts:358 (seeksAgain)
- scenario: A restoring driver leaves a cached pose stale after consecutive seeks until mix time advances. A host following DriverRun's contract calls frame at the landing time and sees the stale pose, but the checker advances to the next time before it reads the driver. With a scene that starts paused, as in the existing paused-seek test, reached is already the last frame and this check performs no output comparison at all.
- evidence: read
- severity: medium
- size: function
- cause: first sample follows an extra sync after the forward seek
- confidence: sure

## The retention check samples before a slow bounded history window fills
- where: src/engine/mix/debug/drivercheck.ts:306 (checks)
- scenario: Run the existing bounded one-second retention scene at rate 0.001 for the default 240 frames. The warmup stops after 18,750 host frames, at about 300 ms of mix time. The next 480 frames add entries with none expiring, so the checker reports growth for a log that levels off once it reaches a full second.
- evidence: read
- severity: medium
- size: function
- cause: warmup time cap assumes a minimum rate absent from the scene contract
- confidence: sure

## A driver that leaks one entry per second passes the retention check
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: A default-rate driver keeps one timing sample per second indefinitely and reports the sample count through size. The 480-frame measurement spans 7.68 seconds, so it adds at most eight entries and the checker accepts it even though no entry ever expires and the count grows without bound.
- evidence: read
- severity: medium
- size: design
- cause: fixed tolerance masks persistent low-frequency growth
- confidence: sure

## Files read

src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 8 findings, files read: 2 -->
