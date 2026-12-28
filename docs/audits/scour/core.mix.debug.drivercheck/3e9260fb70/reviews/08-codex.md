## Sharing an array prefix breaks aliases in later output frames
- where: src/engine/mix/debug/baseline.ts:59 (Path.saveArray)
- scenario: A cumulative event output returns a growing `events` array and a `first` field pointing to its first event object. When the second event is appended, the baseline reuses the first event from its old prefix without registering the current snapshot's first event in `seen`. Its rebuilt `events[0]` and `first` are distinct objects, so `same` rejects the identical output from the transport run because that run preserves the alias.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: prefix reuse bypasses the current frame's reference map
- confidence: sure

## Baseline reconstruction breaks aliases between arrays and maps
- where: src/engine/mix/debug/baseline.ts:23 (Path.save)
- scenario: Return `{ events, byId: new Map([['main', events]]) }`, with `events` an ordinary array of event records. The snapshot preserves the shared array, but the baseline rebuilds the array field and leaves the map pointing at the original snapshot array. Even the first transport frame is reported as different when it returns the same graph.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: opaque collections retain references to nodes that the baseline rebuilds
- confidence: sure

## The seek test skips the scrub draw for drivers that keep what they have emitted
- where: src/engine/mix/debug/drivercheck.ts:246 (checks)
- scenario: A particle driver declares `restores: false` like the Quarks conformance scene. Its frame hook fails when it is called at the time just reported by `onSeek`, but can work after the next sync advances time. `DriverRun.frame` documents that a scrubbing host calls it after each seek. The checker skips that call and sees only the successful frames after sync, so it misses the throw without needing to make any assertion about what the driver should emit.
- evidence: read
- severity: medium
- fix: —
- size: line
- cause: the non-restoring seek path skips drawing the sought frame
- confidence: sure

## Mismatch diagnostics can show both differing outputs as identical
- where: src/engine/mix/debug/outputs.ts:57 (show)
- scenario: Use the existing drivercheck test's alone and shared results `{ x: undefined }` and `{ y: undefined }`. The checker correctly distinguishes the records, then prints that the driver puts out `{}` where it put out `{}` alone, hiding the field that differs. Both records should be rendered with their respective own field visible.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: JSON rendering drops own fields whose value is undefined
- confidence: sure

## The size check reports a bounded rolling log as growing without a bound
- where: src/engine/mix/debug/drivercheck.ts:272 (checks)
- scenario: Extend the bounded driver log in `test/engine/mix/debug/drivercheck.test.ts` to keep the latest 1,000 samples instead of 60. At rate 1 with default frames, the samples are taken after frames 240, 720 and 1,200. The log sizes are 241, 721 and 1,000, so the checker reports growth even though the third sample has already reached the fixed capacity and all subsequent samples stay there.
- evidence: read
- severity: medium
- fix: —
- size: design
- cause: growth during two finite windows is treated as proof of unbounded retention
- confidence: sure

## The fallback snapshot erases map entries when another field prevents cloning
- where: src/engine/mix/debug/outputs.ts:29 (plainCopy)
- scenario: Use the output shape in the existing fallback test, which pairs a callback with data, and include a `Map<string, number>` of emission counts like the tally in the Quarks conformance scene. The callback makes the initial clone throw. The fallback reads the map with `Object.keys`, producing `{}`, so differing counts on a transport or during pause compare equal. A separate callback field should not hide changes to the count data.
- evidence: read
- severity: low
- fix: —
- size: function
- cause: the fallback reads collection contents as enumerable object fields
- confidence: sure

## Files read

src/engine/mix/debug/baseline.ts
src/engine/mix/debug/driver-replay.ts
src/engine/mix/debug/driver-run.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/outputs.ts

<!-- done: 6 findings, files read: 5 -->
