## Early primitive reads accumulate for the lifetime of the mix
- where: src/engine/mix/debug/early-reads.ts:13 (readEarly)
- scenario: A long-lived preview uses probe or pull with successive batches of string or numeric IDs before its first sync. Even once the batches are discarded and the mix starts syncing, every distinct early ID remains in the mix's Set with no eviction or transfer to a managed subject lifecycle.
- evidence: read
- severity: medium
- size: design
- cause: unbounded strong set of primitive subjects
- confidence: sure

## Registry notifications can arrive out of order when different copies of blits are loaded
- where: src/engine/mix/debug/watch.ts:84 (tell)
- scenario: With copies A and B loaded, the first registry listener responds to A's add by creating and immediately closing a mix through B. A later listener gets B's add and gone before it gets A's add, even though the nested changes should wait until every listener has received A's change. The listener set is shared but each module has its own delivery queue and reentrancy flag.
- evidence: read
- severity: medium
- size: design
- cause: module-local notification queue for a global registry
- confidence: sure

## A watcher can execute a hold operation after freeing the hold
- where: src/engine/mix/debug/hold.ts:171 (hold, handle.seek and handle.step)
- scenario: With a pending probe frame, subscribe a watcher that frees the current hold, then call its step or seek. The operation checks live before flushEach, which runs the watcher and frees the hold. It then advances the clock using the freed hold's state. It should stop after the callback has handed the clock back to the host.
- evidence: read
- severity: medium
- size: function
- cause: hold liveness checked only before observer callbacks
- confidence: sure

## A queued frame seek can lose the target of a prepared paged frame
- where: src/engine/mix/debug/hold.ts:77 (hold, pin)
- scenario: Prepare a history window containing a paged frame at 20 ms, then queue a host seek to that frame during a hold. Seek through the hold to 0 ms, loading the window and then cutting its later frame records. Free tries the discarded frame number and throws asynchronously even though it can still seek to 20 ms.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts
- size: function
- cause: validation resolves paged frames without returning the resolved frame to pin
- confidence: sure

## Watching pull can read an output accessor again and throw after a successful pull
- where: src/engine/mix/debug/tap.ts:144 (tap, pull wrapper)
- scenario: Pass a columns object whose x getter hands out a buffer once and throws on a second access. Ordinary pull succeeds using the buffer returned by columnsOf. A watched pull writes that same buffer and then throws from Object.entries. If the second access returns another buffer, the watcher instead reports values pull never wrote.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: output capture rereads the caller's columns object
- confidence: sure

## A watched pull rereads array entries after the samples have been written
- where: src/engine/mix/debug/tap.ts:149 (tap, pull wrapper)
- scenario: Give a simple pull an array whose index getter returns A on its first read and B thereafter. With no lanes, owners, or pull trail, the engine folds A and writes its values, then the watch wrapper reads B from that index and reports B beside A's output. A getter that throws on its second access makes a successful pull throw under watch.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: subject capture reads the source again instead of capturing engine reads
- confidence: sure

## Watching mixes from two copies can disable frame delivery on a shared transport
- where: src/engine/mix/debug/tap.ts:37 (fit)
- scenario: Put a mix from copy A and one from copy B on the same transport and watch both through the shared registry. B installs a sync wrapper that invokes the prototype directly, bypassing A's wrapper, and B's flush only knows B's taps. Stopping A also restores the prototype sync over B's still-active wrapper. Both watches should continue receiving frames while subscribed.
- evidence: read
- severity: medium
- size: design
- cause: separate control and tap tables for the same transport
- confidence: sure

## Two copies can take simultaneous holds on the same transport
- where: src/engine/mix/debug/hold.ts:23 (hold)
- scenario: With a mix from each of two copies on a common transport, hold through A's registry entry and then through B's. Both calls succeed because they consult different control tables. The second set of wrappers takes over, and freeing either hold can restore clock methods while the other still claims ownership.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: transport ownership tracked per loaded copy
- confidence: sure

## Frame delivery can attach an old pose to a frame started by the watcher
- where: src/engine/mix/debug/tap.ts:245 (readyFrame)
- scenario: Probe a watched mix, make an ordinary host seek, then probe again so the second probe flushes the first frame. If that watcher seeks to a third time, the second probe has already been evaluated at the second time, but readyFrame constructs its report with the third time and sequence. The reported pose belongs to the frame in which the probe actually ran.
- evidence: read
- severity: medium
- size: function
- cause: frame metadata captured after invoking a reentrant watcher
- confidence: sure

## A dropped mix keeps watched subjects strongly after their frames expire
- where: src/engine/mix/debug/tap.ts:69 (ageEach)
- scenario: Probe an object on a watched mix, drop the mix from a shared transport, and let that transport continue syncing. The pending frame is delivered, but ageEach never visits the dropped mix. Once pending is cleared, its seen and was sets can still retain objects indefinitely while the dropped mix and its watch remain available.
- evidence: read
- severity: medium
- size: design
- cause: read aging visits only current transport members
- confidence: sure

## Reading a dropped mix through the registry mutates its live subject state
- where: src/engine/mix/debug/watch.ts:171 (register, entry.read)
- scenario: Sync a shared mix, drop it from the transport, then read an object it has never met through its registry entry. The fallback invokes live probe, which links the subject into chains, sets looked, and can update patch state. For example, entry.knows for the object changes from false to true after the debugger read alone. The inspection API is documented as leaving the mix in place.
- evidence: read
- severity: medium
- size: design
- cause: live probe substituted for an isolated projection
- confidence: sure

## Registry entries disagree about how a shared transport got its history
- where: src/engine/mix/debug/watch.ts:142 (register, entry.history)
- scenario: Set the registry's default history, create a transport through copy A without explicit history, then put mixes from copies A and B on it. The same transport's history reports added true through A's mix and false through B's because gave only marked A's private WeakSet.
- evidence: read
- severity: low
- size: design
- cause: registry history provenance stored per module
- confidence: sure

## Finite debugger rate and timestamps can poison a hold's clock
- where: src/engine/mix/debug/hold.ts:137 (hold, held.sync)
- scenario: Sync at zero, take a hold, set its rate to Number.MAX_VALUE and sync at 16. The accepted finite values multiply to Infinity, which is saved as line before transport sync rejects it. Setting the hold rate back to zero or one leaves line infinite, so ordinary syncs through that hold keep throwing.
- evidence: read
- severity: low
- size: function
- cause: unchecked scaled timestamp committed before sync validation
- confidence: sure

## A paused hold can grow bounded history indefinitely when a booker is active
- where: src/engine/mix/debug/hold.ts:133 (hold, held.sync)
- scenario: Create a mix with a finite history window and an active booker, take a zero-rate hold, and keep syncing from the host. Every call reuses the same synthetic timestamp. The booker prevents idleHeldFrame from skipping a tick, but both mix time and the host time used by Frames stay fixed, so neither history pruning path removes the new frame records.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/frames.ts
- size: design
- cause: booker forces history frames while both pruning clocks are frozen
- confidence: sure

## A running hold can write jump entries to the tape
- where: src/engine/mix/debug/hold.ts:89 (hold)
- scenario: On a taped shared transport configured with seek jump, run backwards, then set a positive rate so the drive turns forward. Take a running hold before the next sync, with no recorded host calls ahead. The next held sync drives forward via seekTo, which records a jump. The hold's mute condition allows that write because this is a sync rather than seekHeld and there is no future tape entry.
- evidence: read
- severity: medium
- size: function
- cause: hold tape suppression misses seeks made by driven sync
- confidence: sure

## A debugger seek lets an onWake callback change the host clock immediately
- where: src/engine/mix/debug/hold.ts:49 (hold, seekHeld)
- scenario: Have a mix onWake callback set the host mix's rate, then seek through a hold outside sync. seekUntold calls transport.unhush before returning, so the callback runs with quiet still true. The swapped ramp executes the host's change immediately instead of queuing it until free, and the hush can suppress the rate's tape record.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/entry.ts
- size: function
- cause: seek hush includes delivery of host wake callbacks
- confidence: sure

## A held watch reports synthetic clock time as the host timestamp
- where: src/engine/mix/debug/tap.ts:264 (readyFrame)
- scenario: Sync at host timestamp 100, take a paused hold, then sync at 200 and probe a subject. The watcher reports timestamp 100 for that frame because mix.timestamp tracks the synthetic sync argument. The watched frame's documented host timestamp is 200.
- evidence: read
- severity: low
- fix: src/engine/mix/debug/hold.ts
- size: design
- cause: frame metadata uses the held transport's synthetic clock
- confidence: sure

## Mutating the original tags array changes a queued watched event
- where: src/engine/mix/debug/tap.ts:160 (tap, drain wrapper)
- scenario: Cue a voice with a mutable tags array, drain one of its events while watched, then change the original tags array before the next sync. The watcher receives the edited tags instead of the tags present when the event was drained. The shallow copy snapshots the record fields but still shares the tags array.
- evidence: read
- severity: low
- size: line
- cause: shallow event snapshot aliases tags
- confidence: sure

## A rejected debugger seek delivers the current watch frame prematurely
- where: src/engine/mix/debug/hold.ts:174 (hold, handle.seek)
- scenario: Probe while watched on a taped mix, then ask its hold to seek below the history floor. checkSeek accepts the presence of tape, flushEach delivers the pending frame, and seekHeld rejects the out-of-range time before moving. A second probe at the unchanged clock starts another report for the same frame even though no next frame began.
- evidence: read
- severity: low
- size: function
- cause: pending frames flushed before validating the seek target
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 19 findings, files read: 4 -->
