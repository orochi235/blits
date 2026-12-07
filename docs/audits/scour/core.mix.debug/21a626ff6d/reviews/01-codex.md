## The clone fast path materializes hidden array elements
- where: src/engine/mix/debug/clone.ts:39 (copied)
- scenario: Clone an array whose index 0 is an own nonenumerable property → the copy exposes that value as an enumerable element, where structuredClone leaves a hole. If the array also has an enumerable named property, the key-count shortcut can silently drop it.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: index presence and total key count substitute for checking own enumerable indices
- confidence: sure

## A throwing clone getter leaves its object graph in the global scratch array
- where: src/engine/mix/debug/clone.ts:12 (clone)
- scenario: An enumerable pose getter throws during the fast copy → clone exits before clearing met. The failed graph stays strongly reachable until a subsequent successful traversal, and repeatedly cloning distinct throwing objects grows the retained array.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: shared scratch cleanup is outside a finally block
- confidence: sure

## A getter that reenters clone can break alias preservation
- where: src/engine/mix/debug/clone.ts:12 (clone)
- scenario: Clone an object with properties a and b pointing to the same child and an enumerable getter between them that calls clone(0) → the inner invocation clears the outer visited set, so the result has two child copies where structuredClone retains one shared child.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: nested invocations share and clear one visited set
- confidence: sure

## Copying a Node Buffer leaves the original bytes aliased
- where: src/engine/mix/debug/clone.ts:80 (viewCopy)
- scenario: Use a Buffer as an array-view value copied before a custom fold, then write a byte through the copy → Buffer.slice() returns a view of the original storage, so the fold changes its input.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: a virtual slice call is assumed to allocate independent storage
- confidence: sure

## A DataView from another realm throws when copied
- where: src/engine/mix/debug/clone.ts:78 (viewCopy)
- scenario: Pass a DataView created inside an iframe to arrayCopy → ArrayBuffer.isView recognizes it, but instanceof DataView fails and the code calls its nonexistent slice method.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: realm-local DataView classification
- confidence: sure

## Driver comparisons lose prior frames when output is reused in place
- where: src/engine/mix/debug/drivercheck.ts:127 (checkDriver)
- scenario: Have output() return the driver's reusable plain pose object while frame() changes its x property → all baseline entries end up containing the final pose, so an identical shared run is flagged on its first frame. The paused baseline and the baseline with a taped call also retain mutable references.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: baselines retain output references instead of frame snapshots
- confidence: sure

## The pause check accepts a one-time output change on entering pause
- where: src/engine/mix/debug/drivercheck.ts:156 (checkDriver)
- scenario: A driver advances or emits one extra tick on the first paused callback and then stays still → the check adopts that extra tick as its baseline and passes even though the paused mix put out something new.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: line
- cause: pause baseline is taken after the first paused frame
- confidence: sure

## A non-restoring driver can escape the seek check before a later throw
- where: src/engine/mix/debug/drivercheck.ts:192 (checkDriver)
- scenario: A driver with cumulative irreversible output differs on its first callback after seeking back, then throws on its next callback → comparison stops at the permitted mismatch, the mismatch is discarded, and the throw is never reached.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: early exit for equality checks is reused when divergence is allowed
- confidence: sure

## Driver construction can escape the diagnostic result during the optional-call check
- where: src/engine/mix/debug/drivercheck.ts:260 (seeksAgain)
- scenario: A restoring scene succeeds on earlier constructions but throws when this extra run is made, for example after exhausting a finite pool of driver instances → checkDriver throws instead of returning a problem as it does for other construction failures.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: line
- cause: optional-call detection constructs an extra scene outside the catch
- confidence: sure

## A short driver check misreports ordinary history warmup as a leak
- where: src/engine/mix/debug/drivercheck.ts:209 (checkDriver)
- scenario: Use frames: 16 and a size() reporting one record per frame in a bounded one-second window → the two samples are 17 and 49 records, both within the warmup window, and the check flags growth even though retention levels off after a second.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: the first size sample is tied to frames instead of the retention window
- confidence: sure

## Watching pull consumes an oversized iterator beyond the normal stopping point
- where: src/engine/mix/debug/watch.ts:295 (tap)
- scenario: Pass a generator of a large or unbounded subject stream to pull with a ten-subject column → ordinary pull closes the iterator after eleven values and throws a capacity error. Watching spreads the whole iterator before pull can validate capacity, so it can hang, exhaust memory, or run extra generator side effects.
- evidence: read
- severity: high
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: watcher eagerly materializes an iterable that pull normally consumes with a bound
- confidence: sure

## A throwing registry subscriber interrupts mix construction and notification
- where: src/engine/mix/debug/watch.ts:151 (register)
- scenario: The first debugger listener throws on an add event → constructing a mix throws after inserting it in the registry, and later subscribers miss the add. The same unguarded fanout also skips subsequent gone subscribers on close or collection.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: registry listeners run without per-listener exception isolation
- confidence: sure

## Subjects read while watched remain listed after arbitrarily many idle frames
- where: src/engine/mix/debug/watch.ts:357 (frameOf)
- scenario: Probe an otherwise unnamed subject once, then keep syncing without probing or pulling → subjects() keeps reporting and strongly retaining that subject after it has been absent for more than two frames, until enough new read frames happen or watching stops.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: subject-set rotation runs on reads instead of frame advances
- confidence: sure

## A watcher that unsubscribes from its callback can make a host probe throw
- where: src/engine/mix/debug/watch.ts:291 (tap)
- scenario: Probe while watched, seek to a different frame without a host sync, then probe again. If the sole subscriber unsubscribes while frameOf flushes the earlier frame, untap deletes the tap → the outer probe dereferences taps.get(mix).seen and throws after the real probe succeeded. Pull has the same stale lookup.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: a tap is looked up again after callbacks can remove it
- confidence: sure

## Watching a large drain can throw after the messages have been removed
- where: src/engine/mix/debug/watch.ts:305 (tap)
- scenario: Batch enough queued messages to exceed the runtime's maximum argument count and call drain while watched → the drain has already removed them when push(...out) throws, so the host never receives the drained batch.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: one function argument per drained message
- confidence: sure

## An invalid held sync timestamp is swallowed or poisons later syncs
- where: src/engine/mix/debug/watch.ts:498 (hold)
- scenario: After a finite sync, hold the mix at rate 0 and call sync(NaN) → the wrapper forwards the unchanged finite line and never rejects the invalid host timestamp. Calling sync(Infinity) instead makes line NaN through Infinity times zero, throws, and loses the prior line so the next valid sync starts from the wrong host time.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: host timestamps are used for hold arithmetic before finite-value validation
- confidence: sure

## Queued seeks on a hold defer errors the caller would normally receive immediately
- where: src/engine/mix/debug/watch.ts:443 (hold)
- scenario: Sync a mix without history, hold it, then call the host's mix.seek(mix.now + 100) inside try/catch → pin accepts the forward time and queues it, and the missing-history error surfaces from free as a microtask exception instead of being caught by the host.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: queued seek validation checks target reach but omits seek prerequisites
- confidence: sure

## An old unsubscribe can stop a later watch using the same callback
- where: src/engine/mix/debug/watch.ts:336 (stopper)
- scenario: Subscribe with fn, unsubscribe, subscribe again with fn, then invoke the old cleanup again → it resolves the current tap and deletes the newer subscription, which stops receiving frames.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: unsubscribe identifies a callback rather than its subscription
- confidence: sure

## A queued frame seek can change target after it was validated
- where: src/engine/mix/debug/watch.ts:453 (hold)
- scenario: Pass a mutable { frame: n } selector to a held mix, then reuse it by assigning another frame number before free. If the original frame remains in memory, the queued operation reads the new number and seeks somewhere other than the validated target. An immediate seek consumes the original number before the object is reused.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: deferred frame target captures the caller's mutable object
- confidence: sure

## One noncloneable channel makes watched poses alias otherwise copyable values
- where: src/engine/mix/debug/watch.ts:389 (copy)
- scenario: Probe into a pose with an array-valued channel and an enumerable function property, then mutate the returned array before the watcher receives the frame → clone throws on the function and the fallback shallow-spreads the pose, so the recorded array reflects the later mutation.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/watch.ts
- size: function
- cause: clone failure downgrades the entire pose to a shallow copy
- confidence: sure

## Driver seek checks assume that mix time always advances at host rate one
- where: src/engine/mix/debug/drivercheck.ts:77 (run)
- scenario: Have a restoring scene run at a steady rate of 2. A rewind of 180 host frames subtracts only 2880 ms of mix time when those frames covered 5760 ms → the checker resumes at the wrong scene position and flags correct output.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: seek target is inferred from host frame spacing instead of recorded mix time
- confidence: sure

## The clone fallback can evaluate a stateful getter twice and change its result
- where: src/engine/mix/debug/clone.ts:15 (clone)
- scenario: Clone a plain object with an enumerable getter that increments and returns a counter, followed by a Date property → the fast path reads the getter, then rejects the Date and restarts with structuredClone. The copy contains 2 and the getter ran twice, where structuredClone alone would give 1.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/clone.ts
- size: function
- cause: speculative value reads occur before deciding to restart with structuredClone
- confidence: sure

## The taped-call check compares frame work on opposite sides of the call
- where: src/engine/mix/debug/drivercheck.ts:265 (seeksAgain)
- scenario: Have a driver call set a latch and have frame() copy that latch to the output. The baseline runs frame before the call, so the latch first appears in the next output. During replay sync makes the call before frame, so the latch appears one output earlier and a correctly replayed call is reported as broken.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: baseline injects the host call after frame work but the replay injects it before frame work
- confidence: sure

## Bigint output turns a comparison failure into a misleading throw diagnostic
- where: src/engine/mix/debug/drivercheck.ts:100 (show)
- scenario: Return 1n in the standalone run and 2n in the shared run → same finds a mismatch, but formatting it calls JSON.stringify on the bigint and reports that shared execution threw instead of giving the differing frame and values.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/drivercheck.ts
- size: function
- cause: diagnostic formatting assumes every comparable value is JSON-serializable
- confidence: sure

## A retained freed hold keeps all queued clock calls
- where: src/engine/mix/debug/watch.ts:568 (hold)
- scenario: Queue many clock calls while a hold is active, free it, and keep its handle to inspect now or call free again → the handle keeps the queue and the closures for every already-executed call reachable.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/watch.ts
- size: line
- cause: free drains the queue without releasing its entries
- confidence: sure

## Files read

src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/watch.ts

<!-- done: 25 findings, files read: 3 -->
