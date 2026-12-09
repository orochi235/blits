## A watched pose backed by shared memory can change after recording or during delivery
- where: src/engine/mix/debug/frame.ts:24 (copyPose)
- scenario: A pose includes a Uint8Array on a SharedArrayBuffer, as used for shared numeric storage. After the probe, writing into the live array changes the recorded pose. With two watchers, a write by the first watcher likewise changes what the second watcher reads because both copies still share storage.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: pose copies preserve shared backing storage
- confidence: sure

## Sample copies leave shared nested bytes live while copying top-level bytes
- where: src/engine/mix/debug/clone.ts:189 (copySample)
- scenario: A sample channel holding a Uint8Array on a SharedArrayBuffer is copied into private storage when it is the channel value. Putting that same array inside a plain sample record instead lets a later write to the live bytes change the sample already retained in the pull or fold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nested views take the shared-buffer structured clone path
- confidence: sure

## A native-cloned child loses aliases to the rest of a pose
- where: src/engine/mix/debug/clone.ts:130 (copiedNative)
- scenario: A pose has a position record in one channel and a user-defined class instance in a second channel whose public position field points at that record. The pose copy serializes the instance into a plain object but independently clones its position, so the two copied channels now disagree on object identity. The same break occurs in strict clone after an enumerable getter has already been read, although a native clone of the entire strict input preserves the alias.
- evidence: read
- severity: low
- fix:
- size: design
- cause: native subgraph cloning only registers the root
- confidence: sure

## A fallback snapshot drops the bytes of an ordinary DataView
- where: src/engine/mix/debug/outputs.ts:26 (plainCopy)
- scenario: A driver returns a reused output with a DataView and a callback, as in the existing fallback coverage with Uint8Array. The callback forces the fallback. The DataView has no enumerable byte keys, so its snapshot is an empty object regardless of the bytes the driver wrote.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: ordinary DataView falls through to enumerable-key copying
- confidence: sure

## The checker ignores byte differences in DataView output
- where: src/engine/mix/debug/drivercheck.ts:213 (first)
- scenario: A scene returns a DataView containing byte 1 when run alone and byte 2 on a shared transport. Both views are snapshotted, but the comparator sees two objects with no enumerable keys and reports no shared-transport discrepancy. This also hides a changed byte during pause, with or without shared storage.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: comparison only inspects enumerable keys
- confidence: sure

## A sample loses named metadata on an array of scalar values
- where: src/engine/mix/debug/clone.ts:187 (copySample)
- scenario: Use the named numeric array shape already exercised in clone.test.ts, Object.assign([1, 2, 3], { tag: 'x' }), as a channel retained by the pull sampler. Its stored sample has the elements but loses tag. An object element switches the copy to clonePose and keeps the tag.
- evidence: read
- severity: low
- fix:
- size: line
- cause: scalar-array shortcut copies only iterator values
- confidence: sure

## A capacity-one event log can emit on pause and pass
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: Use the rolling event log from drivercheck.test.ts with capacity one, retaining just the last event. On the first paused frame a bug replaces that last event, then holds it. The changing singleton baseline never qualifies as cumulative, and a same-length replacement is not appended, so the pause check accepts the new event as its reference.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: inference cannot identify a singleton rolling log
- confidence: sure

## Ordinary per-frame arrays can be mistaken for a rolling event log
- where: src/engine/mix/debug/outputs.ts:152 (rolling)
- scenario: A driver reports a per-frame pair [previousValue, currentValue] for consecutive advancing frames, and [currentValue, currentValue] whenever the clock stops. Adjacent advancing pairs overlap by one element, so the checker treats them as an event log and rejects the legitimate first paused pair even though every paused pair is identical.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: overlap alone does not identify cumulative output
- confidence: sure

## An append-only log nested in the output uses quadratic baseline memory
- where: src/engine/mix/debug/outputs.ts:88 (Baseline.push)
- scenario: A driver returns { events: log } with one small event appended per frame, the same nested output shape used by drivercheck.test.ts. A longer run with several thousand frames holds every complete copy of the growing log, so it retains quadratically many event objects. Returning the very same log as the top-level array keeps only its latest copy and lengths.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: prefix storage only applies to top-level arrays
- confidence: sure

## Small periodic leaks can pass the retention check
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: A driver caches one new sample every second of normal playback and never evicts it. With the default 240 frames, the 480-frame measurement spans 7.68 seconds, so size rises by at most eight and the checker reports no growth on every run.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: a fixed growth allowance over a single short window
- confidence: sure

## The checker can miss stale output on the frame shown immediately after a seek
- where: src/engine/mix/debug/drivercheck.ts:356 (seeksAgain)
- scenario: A restoring driver updates its displayed position only when the host timestamp advances. After the back-and-forward seeks a scrubbing host calls frame() immediately at the unchanged host timestamp and sees the stale position. The checker first syncs a later timestamp before calling frame(), so the driver refreshes in time for the comparison and the scrub bug passes.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: only checks output after the next sync
- confidence: sure

## The checker leaves real driver resources allocated after each run
- where: src/engine/mix/debug/drivercheck.ts:165 (checkDriver)
- scenario: The Rapier conformance scene creates a physics simulation for each run. Its sim.close() frees the Rapier worlds and detaches the seek observer, but the checker only calls sim.mix.close(), which unregisters the mix and stops waiting. Every run can leave a live WASM world allocated, including runs that stop early after a comparison or exception.
- evidence: read
- severity: high
- fix: packages/rapier/test/conformance.test.ts
- size: design
- cause: DriverRun has no driver teardown hook
- confidence: sure

## The second seek can consume every remaining comparison on a flat clock
- where: src/engine/mix/debug/drivercheck.ts:358 (seeksAgain)
- scenario: Take the restoring scene that starts paused in drivercheck.test.ts and give it a driver that corrupts its output on a forward seek preceded immediately by a back seek. Every baseline frame has the same mix time, so run.seek scans reached to frames. first() starts at frames + 1 and never calls frame() or output() on that run, leaving the consecutive-seek corruption undetected.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: forward comparison assumes at least one frame remains
- confidence: sure

## A copied length-tracking view becomes fixed if its buffer was copied first
- where: src/engine/mix/debug/clone.ts:254 (clonedView)
- scenario: A pose contains a resizable ArrayBuffer and a Uint8Array made without an explicit length over that buffer. Listing the buffer first causes the watched pose's view to be rebuilt with an explicit length. Resizing the copied buffer later leaves the copied view at its old length, while a native clone of the input and the view-first pose preserve length tracking.
- evidence: read
- severity: low
- fix:
- size: design
- cause: manual reconstruction always supplies an explicit length
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/outputs.ts

<!-- done: 14 findings, files read: 4 -->
