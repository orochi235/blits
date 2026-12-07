## The clone fallback invokes getters twice and can save a different value
- where: src/engine/mix/debug/clone.ts:104 (copied)
- scenario: Clone an object whose first enumerable property is a getter returning `++reads` and whose second property is a Map. The fast path reads the getter before rejecting the Map, then the native fallback reads it again and saves 2. A single structured clone reads it once and saves 1.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: fast path invokes accessors before deciding whether to retry natively
- confidence: sure

## A plain-object proxy can bypass structured clone rejection
- where: src/engine/mix/debug/clone.ts:97 (copied)
- scenario: Pass `new Proxy({ x: 1 }, {})` as default-cloned patch state. The prototype and keys pass the fast path and cloning returns `{ x: 1 }`. Native structured clone would reject the proxy, so this state is silently flattened instead of requiring a patch-specific clone.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: design
- cause: prototype and key checks also accept proxies
- confidence: sure

## One large clone leaves peak scratch storage allocated indefinitely
- where: src/engine/mix/debug/clone.ts:19 (clone)
- scenario: Snapshot a large driver log containing many distinct record objects, then discard the log and continue cloning small poses. Both module-level scratch arrays keep their peak lengths and indexed storage after their slots are cleared, even though later clones only need a few slots.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: reusable scratch arrays have no retention cap
- confidence: sure

## A view clone reads user properties on its backing buffer
- where: src/engine/mix/debug/clone.ts:172 (clonedView)
- scenario: Define a throwing getter named `resizable` on a fixed ArrayBuffer, then clone a Uint8Array over it. Cloning throws the getter's error even though native structured clone reads the buffer's internal state and succeeds.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: resize capability is read through ordinary property lookup
- confidence: sure

## A fallback pose copy breaks aliases between cloneable channels
- where: src/engine/mix/debug/frame.ts:36 (copyPose)
- scenario: A pose has two channels pointing at the same plain object plus a function channel. Whole-pose cloning rejects the function, then the two references are cloned separately. The watched pose exposes two different objects where the host saw one shared object, although both channels are cloneable.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/frame.ts, src/engine/mix/debug/clone.ts
- size: function
- cause: each fallback channel has its own clone identity table
- confidence: sure

## Baseline compaction discards the enumerable properties of array outputs
- where: src/engine/mix/debug/outputs.ts:83 (Baseline.push)
- scenario: A driver consistently returns `Object.assign([1], { status: 'ready' })` alone and on a shared transport. The baseline stores the output as a log and reconstructs it with slice, which drops status. The shared run still has status and fails its comparison against the baseline.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: log compaction assumes every array is fully described by its indexed values
- confidence: sure

## Baseline compaction can replace a past hole with an explicit undefined
- where: src/engine/mix/debug/outputs.ts:110 (extends_)
- scenario: A driver returns `Array(1)` on the first frame and `[undefined, 1]` on the second. Both first elements read as undefined, so the later array is used to rebuild the first. The reconstructed first frame has an enumerable index 0, and the shared run's original sparse array fails the comparison.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/outputs.ts
- size: line
- cause: prefix equality compares indexed values without comparing index presence
- confidence: sure

## Snapshot fallback changes the enumerable structure of sparse arrays
- where: src/engine/mix/debug/outputs.ts:22 (plainCopy)
- scenario: A driver returns an array with a hole and a function element, forcing snapshot fallback. The fallback fills the hole with enumerable undefined and drops any extra enumerable array properties, so differences that same would see in the original arrays can disappear.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/outputs.ts
- size: function
- cause: fallback copies arrays by dense index iteration
- confidence: sure

## The pause check misses the first emission from a quiet cumulative log
- where: src/engine/mix/debug/drivercheck.ts:215 (checks)
- scenario: A driver returns its full event log, with no events during the straight run. Due to a driver bug it appends one event when rate first becomes zero and then stays quiet. The straight baseline never grew, so the checker takes the already-appended event as its paused reference and passes the driver.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts, src/engine/mix/debug/outputs.ts
- size: function
- cause: the first paused output is skipped unless the straight run already demonstrated log growth
- confidence: sure

## The second seek can resume at a later frame with the same mix time
- where: src/engine/mix/debug/drivercheck.ts:94 (run.seek)
- scenario: A restoring driver pauses its mix across the forward target frame and resumes it several frames later at the same mix time. Arrange for its resume rate change to be recorded after the target and for its output to reflect the resumed mix state. The number-based forward seek replays calls through the resume at that timestamp, then the checker compares its next output with the original still-paused frame immediately after the target. The frames represent different points in the tape.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: a mix timestamp does not uniquely identify a frame on a pause plateau
- confidence: sure

## The storage check can sample both times before a slow bounded buffer fills
- where: src/engine/mix/debug/drivercheck.ts:284 (checks)
- scenario: A scene with the default 240 frames runs at rate 0.001 and keeps only the most recent second of mix-time records, one record per frame. Warmup stops at frame 2400 despite advancing only 38.4 ms in mix time. The second sample at frame 4800 is still below one second, so the size has nearly doubled and the driver is reported as leaking even though the buffer levels off when its documented window fills.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: reaching the warmup frame cap is treated as having filled the retention window
- confidence: sure

## A custom fold receives an array accumulator with its metadata erased
- where: src/engine/mix/debug/clone.ts:127 (copy)
- scenario: Give a custom fold an array rest value such as `Object.assign([0], { scale: 2 })` and have its fold use the accumulator's scale. Cue validation accepts the array as copyable, but folding into the spread copy reads scale as undefined and can produce NaN instead of the scaled value. Spreading also fills holes, so a fold testing whether an index is present can take the wrong branch.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: array spread copies iteration results instead of preserving own array properties
- confidence: sure

## The fallback snapshot can overflow the stack on deeply nested plain data
- where: src/engine/mix/debug/outputs.ts:29 (plainCopy)
- scenario: Return a deeply nested linked chain of ordinary objects, for example 20,000 nodes. Once the native clone reaches its recursion limit, snapshot retries with another recursive traversal, which also overflows. A deterministic driver's output is reported as a playback throw instead of being compared.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/outputs.ts, src/engine/history/history.ts
- size: design
- cause: snapshot fallback and equality both recurse in proportion to nesting depth
- confidence: likely

## Files read
src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/frame.ts
src/engine/mix/debug/outputs.ts
<!-- done: 13 findings, files read: 4 -->
