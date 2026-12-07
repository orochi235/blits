## Suppressing a tape entry still overwrites the next recorded call's stamp
- where: src/engine/mix/debug/hold.ts:92 (hold)
- scenario: Record a host call in a frame after a previous call at the same host time, then hold and seek to the preceding frame. Make a host call there while the tape still has the later entry. The guard discards the entry only after record has minted its stamp. When both calls mint the same predecessor and next stamp, the discarded call replaces the saved entry's frame and timing metadata, so replay can land the saved call in the wrong frame.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: tape guard runs after stamp mutation
- confidence: likely

## Watched pull can throw after writing a valid output column
- where: src/engine/mix/debug/tap.ts:132 (tap)
- scenario: Supply a Float64Array whose slice method throws, for example a typed-array subclass with a throwing species constructor. Unwatched pull fills the buffer without calling slice. Watched pull fills it and then throws from the debugger's copy.
- evidence: read
- severity: low
- fix:
- size: line
- cause: snapshot calls overridable typed-array method
- confidence: sure

## Watched pull reads an accessor-backed output column twice
- where: src/engine/mix/debug/tap.ts:133 (tap)
- scenario: Give pull an enumerable column getter that returns a fresh Float64Array each time. The engine fills the first buffer, then the tap reads the getter again and reports the untouched second buffer. A stateful getter that refuses a second access instead makes the watched host call throw.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: tap rereads the output mapping after pull
- confidence: sure

## Watched pull can report subjects that were never sampled
- where: src/engine/mix/debug/tap.ts:139 (tap)
- scenario: Pull an array containing A. During A's pose callback replace that array slot with B while leaving the length unchanged. The engine already captured A for its fold, but the tap rereads the array afterward, attributes A's output to B, and lists B as recently read.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: tap reconstructs subject order after sampling
- confidence: sure


## A held step can overshoot when the tape replays a rate change
- where: src/engine/mix/debug/hold.ts:132 (stepBy)
- scenario: At rate 1, record a change to rate 2 at mix time 100. Seek back with a hold to mix time 50 and step 100 ms. The hold computes a 100 ms host gap at rate 1, then sync replays the rate change halfway through that gap and lands at mix time 200. The requested destination was 150.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: step inverts the current pace before replay changes it
- confidence: sure

## A hold can silently discard a rate change requested before it was taken
- where: src/engine/mix/debug/hold.ts:54 (later)
- scenario: While a mix sleeps, set its rate so Transport.ramp defers it to the next sync. Take a hold and seek or sync while held. Transport.unheld clears the deferred ramp and invokes the swapped ramp method. A held seek applies the ramp in its hush before restoring historical state, so a seek to before the rate request can undo it with no queued request left to apply on free.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/seek/entry.ts
- size: function
- cause: held seek drains the pending host ramp into historical state
- confidence: likely

## Invalid negative rates are deferred until free
- where: src/engine/mix/debug/hold.ts:103 (hold)
- scenario: Hold a mix with no history and set its rate to -1. The held path accepts it and returns. Free later raises the error on a microtask. Without the hold the rate setter rejects the call synchronously, where the caller can catch it. The same occurs for a taped mix that has never synced.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: held ramp omits state-dependent rate validation
- confidence: sure

## A frame seek beyond memory can be queued before its data is prepared
- where: src/engine/mix/debug/hold.ts:79 (pin)
- scenario: On a held transport with a history store, request a frame older than the first in-memory frame without preparing it. The guard accepts the number based on the presence of the store alone. If no preparation happens before free, free sends the missing-frame error to a microtask, while the equivalent unheld seek throws at the call site.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: queued seek checks potential reach instead of loaded frame availability
- confidence: sure

## A watcher can free a hold and the old step still moves the clock
- where: src/engine/mix/debug/hold.ts:193 (step)
- scenario: After a watched probe, call step on a hold. The flush invokes the watcher, which frees the hold and returns. The old step proceeds with its synthetic timestamp and can consume the rebase free had just set for the host's next sync. The same reentrancy lets seek move the mix after its hold was freed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: hold liveness checked before a user callback only
- confidence: sure

## A paused hold can lose its synthetic clock with finite timestamps
- where: src/engine/mix/debug/hold.ts:145 (hold)
- scenario: Sync at -Number.MAX_VALUE, take a paused hold, then sync at Number.MAX_VALUE. Subtracting the two finite times overflows, and multiplying by the hold rate of zero produces NaN. The wrapped sync throws and the stored synthetic clock is lost. The held time should stand still.
- evidence: read
- severity: low
- fix:
- size: function
- cause: gap arithmetic overflows before the pause is applied
- confidence: sure

## A dropped mix's watched frame is stranded at the next transport sync
- where: src/engine/mix/debug/tap.ts:59 (flushEach)
- scenario: Watch a mix on a shared transport, probe it, drop it, and keep syncing the transport. The flush walks current members only, so the watch never receives the pending frame and the snapshot stays retained by the tap until another read or teardown. A watcher should receive the already-read frame when the next transport frame begins.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: pending frame delivery depends on current transport membership
- confidence: sure

## Shared registry changes can arrive out of order across copies
- where: src/engine/mix/debug/watch.ts:83 (tell)
- scenario: Load two copies and register listeners A and B. In A's callback for the first copy's add, create a mix through the second copy. B receives the later mix's add before the earlier one because the second copy dispatches while the first is still notifying A. Creating both mixes through one copy delivers the changes in creation order.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared listeners use module-local dispatch state
- confidence: sure

## A paused hold grows frame history without bound while the host keeps syncing
- where: src/engine/mix/debug/hold.ts:147 (hold)
- scenario: Keep calling sync from an animation loop on a mix with bounded in-memory history while its debugger hold is paused. The hold passes the same synthetic timestamp each time. The forward transport still ticks and appends a frame every sync. Frame retention advances neither its host-time cutoff nor its mix-time cutoff, so all paused frames accumulate for the duration of the hold.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/frames.ts
- size: design
- cause: history ages on two clocks that the hold freezes while still appending frames
- confidence: sure

## Dropping one held mix in its wake callback skips the next mix's wake
- where: src/engine/mix/debug/hold.ts:176 (hold)
- scenario: Hold a shared transport with mixes A and B. In A's onWake callback, drop A from the transport. Change the hold rate from zero to one. Waking A splices the same member array the rate setter is iterating, so B shifts into the index already visited and its own listener never hears the resume.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: wake callbacks mutate the iterated member array
- confidence: sure

## Files read

src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 14 findings, files read: 3 -->
