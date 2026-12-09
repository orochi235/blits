## Wrapped cumulative logs retain a full copy per frame
- where: src/engine/mix/debug/outputs.ts:83 (Baseline.push)
- scenario: A scene returns its entire event log as `{ events: log }`, appending one plain record per frame. Over 10,000 frames the checker retains about 50 million cloned records even though the log itself holds about 10,000. The documented cumulative output mode can exhaust the test heap. The prefix compression only applies when the log itself is the root value.
- evidence: read
- severity: medium
- size: design
- cause: prefix compression only handles root arrays
- confidence: sure

## A one-entry rolling log can emit once on pause without detection
- where: src/engine/mix/debug/outputs.ts:129 (hasRing)
- scenario: A driver exposes its most recent emitted event as a bounded log with capacity one. Each advancing frame replaces that entry with a new event ID. A bug emits one new event on the first paused frame and then stops. The one-entry log never qualifies as rolling or appended, so the pause check accepts the new event as its baseline and reports no problem.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: output shape cannot distinguish a one-entry log from per-frame output
- confidence: sure

## Overlapping per-frame output is mistaken for a rolling log
- where: src/engine/mix/debug/outputs.ts:152 (rolling)
- scenario: A driver reports the start and end timestamps of the interval it processed this frame. With a zero-width first frame followed by intervals `[0,16]`, `[16,32]`, `[32,48]` and so on, a zero-width pause interval legitimately differs from the last advancing interval. For a direct reproduction with the initial frame included, emit `[previous, now]` on every frame, with both initially zero. The first transition `[0,0]` to `[0,16]` also qualifies as a shift, so two transitions mark the output cumulative and the checker flags the valid first paused frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: design
- cause: overlapping samples are used to infer output semantics
- confidence: sure

## The double-seek check skips the frame at the landing point
- where: src/engine/mix/debug/drivercheck.ts:356 (seeksAgain)
- scenario: A restoring driver displays its cached pose while scrubbing, but its seek callback leaves that pose stale on a forward seek. Its next advancing frame refreshes the pose. The documented host calls frame at the seek destination and displays the stale pose. The checker advances the clock before its first frame call, so every comparison can pass. For a scene that comes to rest by the forward destination, the equal-time scan can also move reached to the last frame and leave zero comparisons.
- evidence: read
- severity: medium
- size: function
- cause: comparison starts one sync after the seek destination
- confidence: sure

## The retention check samples a bounded cache before its window fills at slow rates
- where: src/engine/mix/debug/drivercheck.ts:310 (checks)
- scenario: Use the bounded retention scene in drivercheck.test.ts with rate 0.001, the default frame count and one entry per frame retained over the previous second of mix time. At the warmup cap of 18,750 frames only 300 ms of mix time have played. The next 240 frames add 240 entries, triggering a growth diagnostic even though the cache levels off once its one-second window fills.
- evidence: read
- severity: medium
- size: function
- cause: warmup assumes a minimum playback rate of 0.01
- confidence: sure

## A leak at a normal event cadence passes the size check
- where: src/engine/mix/debug/drivercheck.ts:315 (checks)
- scenario: A driver emits and keeps one event every second of mix time, exposes the number kept through size, and runs at rate 1 for the default 240 frames. The measurement interval is 480 frames or 7.68 seconds, so the unbounded log grows by seven or eight entries and passes the greater-than-eight test on every run.
- evidence: read
- severity: medium
- size: design
- cause: growth threshold exceeds the number of events in the sampling window
- confidence: sure

## DataView output bytes are invisible to the checker
- where: src/engine/mix/debug/outputs.ts:7 (snapshot)
- scenario: A driver publishes a packed output through a DataView, as exercised by the existing output snapshot test. Its standalone and shared runs write different bytes through views of the same length. The snapshots preserve the bytes, but same sees no enumerable keys on either DataView, so all values compare equal. A DataView nested in an otherwise plain output has the same problem.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: output equality uses enumerable properties for byte views
- confidence: sure

## The documented Rapier conformance scene leaks native worlds
- where: src/engine/mix/debug/drivercheck.ts:167 (checkDriver)
- scenario: Run the Rapier conformance example linked from docs/drivers.md. Each make creates a physics instance and returns its mix. Checker teardown calls mix.close(), which unregisters the mix. The native worlds are only freed by sim.close(), and DriverRun has no teardown hook the example can supply for the runs the checker owns. Repeating the test accumulates native allocations.
- evidence: read
- severity: medium
- fix: packages/rapier/test/conformance.test.ts
- size: design
- cause: checker teardown only closes the debug registration
- confidence: sure

## The call check sizes its history from playback without the call
- where: src/engine/mix/debug/drivercheck.ts:370 (seeksAgain)
- scenario: Give a restoring scene a call that performs a taped rate write to 100, a supported Mix.call operation. The default straight run without the call fits in the 60-second history. In the call run, the 120 frames after the call advance 192 seconds of mix time. The seek from frame 240 back to frame 60 then rejects an expired frame, so a correctly taped call fails conformance before any replay comparison.
- evidence: read
- severity: medium
- size: function
- cause: history sizing ignores time advanced by the call under test
- confidence: sure

## Files read

src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 9 findings, files read: 2 -->
