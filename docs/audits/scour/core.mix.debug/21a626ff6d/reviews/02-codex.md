## The fast clone can invoke a getter twice and capture the wrong value
- where: src/engine/mix/debug/clone.ts:54 (copied)
- scenario: Clone an object with an enumerable getter returning an incrementing counter followed by an enumerable Date property. The fast path reads the getter, then falls back at the Date and reads the getter again. The clone captures the second value, and the host observes two getter calls instead of one.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reads properties before deciding whether to fall back
- confidence: sure

## A throwing getter leaves the source graph in shared clone scratch storage
- where: src/engine/mix/debug/clone.ts:12 (clone)
- scenario: A getter throws while a pose or a history state is copied. The object already entered met, and the exception skips cleanup. If no later clone succeeds, the module keeps the failed input alive indefinitely. Repeated clones of distinct objects with throwing getters accumulate references.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: cleanup only runs on successful traversal
- confidence: sure

## The fast array clone turns hidden or inherited indices into own elements
- where: src/engine/mix/debug/clone.ts:38 (copied)
- scenario: Clone a one-element array whose index 0 was made non-enumerable with Object.defineProperty. The result has an enumerable element at 0, while structuredClone preserves the length and leaves a hole. An inherited index can also fill a hole because the test uses in.
- evidence: read
- severity: low
- fix:
- size: function
- cause: index presence used in place of own enumerable property membership
- confidence: sure

## Typed-array copies can still alias the source bytes
- where: src/engine/mix/debug/clone.ts:80 (viewCopy)
- scenario: Use a Node Buffer as a channel value passed into copy. The method calls Buffer.slice, which returns a view of the same bytes, so a fold that writes to its copy can overwrite the original patch value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: assumes every view implements slice as a copying operation
- confidence: sure

## A DataView from another realm throws when copied
- where: src/engine/mix/debug/clone.ts:77 (viewCopy)
- scenario: Pass a same-origin iframe's DataView as a value to arrayCopy or copy. ArrayBuffer.isView accepts it, but instanceof DataView in this realm fails and the helper calls a nonexistent slice method.
- evidence: read
- severity: low
- fix:
- size: function
- cause: realm-local DataView detection
- confidence: sure

## Reused driver output makes frame comparisons use the wrong baseline
- where: src/engine/mix/debug/drivercheck.ts:127 (checkDriver)
- scenario: A driver mutates and returns the same pose object each frame, as when probing into an output buffer. Every entry in want becomes the final frame's pose, so an identical shared run can fail from frame zero. The paused baseline and the call-replay baseline also keep live references, which can hide mutations.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: observations kept by reference across frames
- confidence: sure

## The pause check misses output sent on the first paused frame
- where: src/engine/mix/debug/drivercheck.ts:156 (checkDriver)
- scenario: A driver appends one extra event to its cumulative output on the transition to rate zero and then stays still. The checker takes its baseline after that extra event, so the pause check passes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: baseline sampled after the transition under test
- confidence: sure

## The seek check stops driving a non-restoring scene at its first expected mismatch
- where: src/engine/mix/debug/drivercheck.ts:186 (checkDriver)
- scenario: A non-restoring driver keeps cumulative output, which naturally differs from the original run immediately after seeking back. If the driver then throws on a later replay frame, the checker misses it because first already returned and the mismatch was discarded.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: restoration comparison controls playback for non-restoring scenes
- confidence: sure

## BigInt output mismatches lose their frame and values
- where: src/engine/mix/debug/drivercheck.ts:100 (show)
- scenario: A driver reports an increasing BigInt event count. If a shared run disagrees with the standalone count, JSON.stringify throws and the result reports a throw on the shared transport instead of the actual output mismatch.
- evidence: read
- severity: low
- fix:
- size: function
- cause: diagnostic rendering assumes JSON serialization succeeds
- confidence: sure

## An infinite frame count hangs the checker
- where: src/engine/mix/debug/drivercheck.ts:120 (checkDriver)
- scenario: A caller sets frames to Infinity, for example by dividing a target duration by a zero interval when building the scene. The initial playback loop never terminates and keeps appending to its output array.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: frame count accepted without a finite bound
- confidence: sure

## The retention check can flag a bounded driver before its history fills
- where: src/engine/mix/debug/drivercheck.ts:210 (checkDriver)
- scenario: Set frames to 20 for a driver that retains about one second of frames. The first size sample sees 21 entries and the later one sees 61, beyond the growth threshold, even though the log stops growing once that second fills.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retention warmup is shorter than the configured history window
- confidence: sure

## A scene setup failure can escape the driver's diagnostic wrapper
- where: src/engine/mix/debug/drivercheck.ts:260 (seeksAgain)
- scenario: A restoring scene's factory throws on a later invocation, such as when an external fixture can only be allocated a fixed number of times. If it throws during the extra setup used to check for call, checkDriver throws instead of returning a diagnostic as it does for its other setup attempts.
- evidence: read
- severity: low
- fix:
- size: line
- cause: optional call detection constructs a scene outside the try block
- confidence: sure

## A throwing registry subscriber can abort mix creation and suppress notifications
- where: src/engine/mix/debug/watch.ts:151 (register)
- scenario: A debugger's first registry listener throws on add. The mix already joined its transport and was listed, but mix creation throws before returning it and later listeners miss the event. The same dispatch pattern on close and collection prevents later subscribers from hearing gone.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: registry callbacks dispatch without exception isolation
- confidence: sure

## Watching a pull bypasses the engine's bounded iterable read
- where: src/engine/mix/debug/watch.ts:295 (tap)
- scenario: Pull from an unbounded subject generator into a one-row Float64Array. The normal pull consumes two subjects and throws a capacity error. The watched pull spreads the entire generator before the capacity check, so it hangs or exhausts memory.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: eager materialization before buffer capacity validation
- confidence: sure

## A large watched drain can throw after consuming the events
- where: src/engine/mix/debug/watch.ts:305 (tap)
- scenario: A batch job drains hundreds of thousands of queued events at once. The real drain removes and returns them, but the watch wrapper spreads them into a single push call and can exceed the engine's argument limit. The host receives an exception after the queue is cleared.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: unbounded argument spread
- confidence: sure

## A watcher can unsubscribe during a probe and make the host's probe throw
- where: src/engine/mix/debug/watch.ts:291 (tap)
- scenario: A patch evaluated by probe invokes code that closes the mix or stops its last watcher. The in-progress probe wrapper resumes after the patch with its tap already removed and dereferences it. The same problem occurs if the last watcher unsubscribes during frameOf's flush after a hold step, or if a pull iterator unsubscribes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: instrumentation assumes the tap survives callback reentrancy
- confidence: sure

## Subjects seen by a watcher linger through frames with no reads
- where: src/engine/mix/debug/watch.ts:357 (frameOf)
- scenario: Watch a mix, probe a subject once, then sync many times without another probe, pull, or nonempty drain. subjects() still lists that subject and the tap retains it, although the API promises subjects read in the last two frames.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: subject buckets rotate on reads instead of frame boundaries
- confidence: sure

## An old unsubscribe can stop a later registration of the same watcher
- where: src/engine/mix/debug/watch.ts:337 (stopper)
- scenario: Register fn, call the returned stop function, register fn again, then call the old stop function during cleanup. It removes the new subscription because it looks up fn in the current tap. The registry unsubscribe has the same behavior with its shared set.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unsubscribe identifies a callback instead of its subscription
- confidence: sure

## Closing a mix leaves a retained debugger entry able to reinstall hooks
- where: src/engine/mix/debug/watch.ts:147 (register)
- scenario: Retain a Watched entry across mix.close(), then use it to attach a watcher or take a hold. Those operations still install hooks, and another close exits at the missing registry reference without removing the new hooks or freeing the hold.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retained entry can mutate state after unregister becomes a no-op
- confidence: sure

## Held sync stops validating the host timestamp and can poison its clock
- where: src/engine/mix/debug/watch.ts:498 (hold)
- scenario: After a valid sync, send Infinity while paused. Infinity times the hold's zero rate makes line NaN, host is updated, and the underlying sync throws. The next valid timestamp initializes line to that timestamp and can jump the paused mix forward. A NaN timestamp can also be swallowed because the wrapper passes its previous line to the underlying sync.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: hold bookkeeping runs before validating the incoming timestamp
- confidence: sure

## A held seek can postpone a missing-history error until release
- where: src/engine/mix/debug/watch.ts:446 (pin)
- scenario: Sync a standalone mix created with no history, take a hold, and call mix.seek with a future time. The lightweight check accepts the time and queues the request. An ordinary seek would throw synchronously. Releasing the hold surfaces the error on a microtask after the host has lost its chance to catch it around seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred seek validation omits the history and tape prerequisites
- confidence: sure

## A freed hold retains references from every deferred clock call
- where: src/engine/mix/debug/watch.ts:568 (hold)
- scenario: Keep a hold handle after freeing it, as debugger state can do. A long series of queued ramp and seek calls remains in queue even after replay, including the frames pinned by queued frame seeks, because the retained free method closes over queue and never empties it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: deferred call queue survives release
- confidence: sure

## A watcher in another loaded copy can replace the transport's active hold
- where: src/engine/mix/debug/watch.ts:221 (ctlOf)
- scenario: Two loaded copies create mixes on one transport. Take a hold through the first copy's entry, then watch the second mix through its entry. The second copy installs a sync wrapper around the prototype with its own empty hold state. Host sync now advances the clock despite the first handle's rate of zero, and out-of-order cleanup can restore an obsolete wrapper.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: transport hook ownership is private to each copy despite the shared registry
- confidence: sure

## The fast clone accepts proxies that native structured cloning refuses
- where: src/engine/mix/debug/clone.ts:49 (copied)
- scenario: Clone a shallow reactive state object implemented as a Proxy around a plain object. The fast path returns a plain snapshot of its exposed properties, whereas structuredClone rejects the proxy. The result also depends on shape: nesting the same proxy past the fast-path depth makes it throw.
- evidence: read
- severity: low
- fix:
- size: design
- cause: plain-prototype test also accepts proxies
- confidence: sure

## A nested clone can erase the outer clone's alias tracking
- where: src/engine/mix/debug/clone.ts:12 (clone)
- scenario: Clone an object with fields a and b pointing to the same shallow object, with an enumerable getter between them that calls clone on unrelated data and returns a number. The inner clone clears met, so a and b become separate copies instead of sharing the same cloned object.
- evidence: read
- severity: low
- fix:
- size: function
- cause: nested invocations share traversal scratch state
- confidence: sure

## Driver seek checks assume every mix runs at the host clock's rate
- where: src/engine/mix/debug/drivercheck.ts:76 (run)
- scenario: A valid scene sets its mix or supplied transport to rate 0.5 and runs the default number of frames. The seek check subtracts the full host-time interval from mix.now, which lands before the mix was born instead of at the earlier frame. It reports a seek failure for the scene.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: reconstructs recorded mix times from unscaled host-frame gaps
- confidence: sure

## The checker can seek outside the history it configured
- where: src/engine/mix/debug/drivercheck.ts:61 (run)
- scenario: Set frames to 6000 for a normal rate-one scene. The first seek goes back 4500 frames, or 72000 ms, but the checker gave the scene only 60000 ms of history. It reports a seek failure even when the driver restores correctly within its available history.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed history duration paired with a configurable playback duration
- confidence: sure

## The branch check can pass without switching to an old branch
- where: src/engine/mix/debug/drivercheck.ts:301 (seeksAgain)
- scenario: A tape stores calls but loses the old future when a new branch is made. If the optional call has no effect on the reported output through the end of the check, the final comparison reports success even though branches() found no old future and switchBranch was never called.
- evidence: read
- severity: low
- fix:
- size: line
- cause: missing old branch treated as a successful comparison setup
- confidence: sure

## A watcher can miss another mix's frame when it drops a transport member
- where: src/engine/mix/debug/watch.ts:239 (fit)
- scenario: Watch and probe two mixes on the same transport. When the first watcher receives its frame at the next sync, it drops its own mix. The membership array shifts and the loop skips the second mix's pending frame. A later read may deliver it late, but a host that stops reading or syncing can miss it.
- evidence: read
- severity: low
- fix:
- size: line
- cause: iterates the live member array across user callbacks
- confidence: sure

## The shallow probe fallback leaves old frames sharing mutable pose values
- where: src/engine/mix/debug/watch.ts:389 (copy)
- scenario: Reuse a pose containing a callback-valued channel and a mutable position array. The callback makes structured cloning fail, and the fallback keeps the original position array. Changing the array before the next sync changes the earlier recorded probe the watcher receives.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: one uncloneable field downgrades the entire snapshot to a shallow copy
- confidence: sure

## Files read
src/engine/mix/debug/clone.ts
src/engine/mix/debug/drivercheck.ts
src/engine/mix/debug/watch.ts

<!-- done: 30 findings, files read: 3 -->
