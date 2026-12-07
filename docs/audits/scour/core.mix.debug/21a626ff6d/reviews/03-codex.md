## The clone fast path turns hidden array elements into visible data
- where: src/engine/mix/debug/clone.ts:39 (copied)
- scenario: Clone an array of length one with a non-enumerable own property at index 0 → the clone has an enumerable element at index 0, where structuredClone preserves the length and leaves a hole.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: the array loop checks index presence instead of own enumerability
- confidence: sure

## Mutable driver outputs erase the history used for comparisons
- where: src/engine/mix/debug/drivercheck.ts:127 (checkDriver)
- scenario: A driver returns its accumulated events array from output() and appends to it each frame → the baseline for every frame becomes the final array, so a correct shared run mismatches at frame zero. In the pause check the same aliasing can hide events appended during the pause.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: historical outputs are retained by reference
- confidence: sure

## The pause check misses output emitted on the first paused frame
- where: src/engine/mix/debug/drivercheck.ts:156 (checkDriver)
- scenario: A driver sends one additional event on its first frame at rate zero and then holds steady → the checker accepts the changed output as its pause baseline, though the promised check is that pausing puts out nothing new.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: line
- cause: pause baseline is sampled after the first paused frame
- confidence: sure

## Scene setup can throw out of the checker during the optional call probe
- where: src/engine/mix/debug/drivercheck.ts:260 (seeksAgain)
- scenario: A restoring scene's make() throws on a later setup, such as when earlier runs have consumed its available resources, and that setup is the optional call probe → checkDriver throws instead of returning the error among its problem strings.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: line
- cause: extra scene construction outside the exception handler
- confidence: sure

## Watching pull removes its bound on iterable consumption
- where: src/engine/mix/debug/watch.ts:295 (tap)
- scenario: Pull a generator of 100 subjects into a column with room for 10 → the watched mix reads all 100 before throwing, where the unwatched mix closes the generator after reading 11. An unbounded generator hangs or exhausts memory only while watched.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts, src/engine/lanes/pull/pull.ts
- size: function
- cause: the watch wrapper eagerly spreads the input before pull can bound it
- confidence: sure

## A stopped watcher can make the host's in-flight probe throw
- where: src/engine/mix/debug/watch.ts:291 (tap)
- scenario: A patch callback invoked by a watched probe stops the last watcher or closes the mix → probe finishes computing its pose, but the wrapper dereferences the deleted tap in frameOf or when recording the subject, so the host loses the pose to a TypeError.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: wrappers assume the tap survives user code during a read
- confidence: sure

## Stopping an old watch can remove a later subscription
- where: src/engine/mix/debug/watch.ts:337 (stopper)
- scenario: Subscribe with a callback, stop it, subscribe again with the same callback, then invoke the original stop function again → it removes the second subscription.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: unsubscribe finds the current tap by callback identity with no subscription lifetime check
- confidence: sure

## Subject enumeration retains reads after arbitrarily many unread frames
- where: src/engine/mix/debug/watch.ts:357 (frameOf)
- scenario: A host probes a temporary object once and keeps syncing without probing or pulling again → subjects() keeps returning and retaining the object long after the documented two-frame window.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: subject sets rotate only on a recorded read
- confidence: sure

## Registry callbacks can abort mix construction and starve other listeners
- where: src/engine/mix/debug/watch.ts:151 (register), src/engine/mix/debug/watch.ts:166 (unregister), src/engine/mix/debug/watch.ts:64 (registry)
- scenario: The first registry listener throws while a mix is added → mix construction throws after registration and later listeners never see the add. The same listener can suppress later listeners' gone notification on close or collection.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: registry callbacks are dispatched without exception isolation
- confidence: sure

## Closing the last listed mix during the hold wake can strand the transport
- where: src/engine/mix/debug/watch.ts:508 (hold)
- scenario: A transport onWake callback closes its last listed mix when hold() wakes it → unregister tries to free the hold before its handle is initialized. The resulting ReferenceError is deferred by woke(), leaving the transport held after the mix was unlisted.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: synchronous wake is dispatched before publishing the initialized hold handle
- confidence: sure

## A held seek can defer a predictable missing-tape error until release
- where: src/engine/mix/debug/watch.ts:446 (hold's pin)
- scenario: Sync a mix with history but no tape, hold it, and call mix.seek(mix.now + 100) → the call returns normally and the seek fails later from free(), which reports the exception asynchronously. The equivalent unheld call throws to its caller immediately.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts, src/engine/history/seek/seek.ts
- size: function
- cause: queued seek validation only checks the destination
- confidence: sure

## An invalid host timestamp can silently corrupt a held clock
- where: src/engine/mix/debug/watch.ts:498 (hold's sync)
- scenario: Pass Infinity to transport.sync while a synced transport is held at rate zero → the wrapper makes its internal line NaN before the underlying sync throws. The next valid timestamp initializes that line from the host clock and can advance the supposedly paused mix. A NaN timestamp can also bypass validation when the line is already finite.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: the wrapper updates clock bookkeeping before validating the original timestamp
- confidence: sure

## A watched pull loses the column named __proto__
- where: src/engine/mix/debug/watch.ts:298 (tap)
- scenario: Pull an own enumerable column named __proto__ from a kit with that channel → the host's column is written but its watched copy is assigned as the prototype of the snapshot's columns object and disappears from own keys.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: arbitrary channel names are assigned onto an object with the legacy prototype setter
- confidence: sure

## Clone can call an enumerable getter twice for one snapshot
- where: src/engine/mix/debug/clone.ts:12 (clone)
- scenario: Clone an object with an enumerable getter returning ++counter followed by an enumerable nested object deep enough to require the fallback → the getter runs once on the fast path and again in structuredClone, so the snapshot records 2 and the counter increments twice instead of once.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: speculative reads invoke accessors before the fast path knows it can finish
- confidence: sure

## Copying a Node Buffer leaves the copy aliased to its source
- where: src/engine/mix/debug/clone.ts:80 (viewCopy)
- scenario: Pass a Node Buffer as a typed-array channel value copied for a writable fold → Buffer.slice() returns a view of the same bytes, so writing the supposed copy changes the original.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: typed-array copying relies on polymorphic slice semantics
- confidence: sure

## Short driver runs can flag bounded history as growth
- where: src/engine/mix/debug/drivercheck.ts:210 (checkDriver)
- scenario: Set frames to 30 and report size as the number of per-frame entries retained for the configured history duration → in the one-second run the first sample holds 31 entries, while the later sample holds roughly 63. The checker reports growth because its first sample was before the retention window filled.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: the warmup length assumes frames spans at least a second
- confidence: sure

## An infinite driver frame count never returns a result
- where: src/engine/mix/debug/drivercheck.ts:127 (checkDriver)
- scenario: Pass frames: Infinity → the baseline loop keeps appending outputs until the process runs out of memory, instead of reporting an invalid frame count.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: line
- cause: frame count is not validated before using it as a loop bound
- confidence: sure

## The driver call check compares frames with different host call timing
- where: src/engine/mix/debug/drivercheck.ts:266 (seeksAgain)
- scenario: A restoring driver tapes a state update in call() and caches rendered output in frame() → the baseline at the call frame renders before the update, while replay applies the update during sync before frame(). The checker reports a replay mismatch even though the call replayed and the driver rendered the state it had at each frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: baseline host call runs after frame while replay inserts it before frame
- confidence: sure

## One-way driver playback stops checking for throws at the first expected mismatch
- where: src/engine/mix/debug/drivercheck.ts:192 (checkDriver)
- scenario: A non-restoring driver keeps an accumulated log, so its output differs immediately after a seek back, and a later replayed frame throws → first() stops at the harmless mismatch, the checker discards that mismatch, and the throwing frame is never run.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: the equality check controls replay length even when equality is irrelevant
- confidence: sure

## Watching a large drain can throw after consuming the events
- where: src/engine/mix/debug/watch.ts:305 (tap)
- scenario: Accumulate more events than the runtime allows as function arguments and call drain() on a watched mix → the real drain empties the queue, then spreading the result into push throws a RangeError, so the caller never receives the drained events.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: an unbounded event array is spread into a function call
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/watch.ts

<!-- done: 20 findings, files read: 3 -->
