## A transport with no mixes never timestamps marks announced before its first sync
- where: src/engine/time/transport/transport.ts:781 (announce)
- scenario: Create a transport and announce a named score mark without an explicit timestamp before syncing it. Sync at 100 with no mixes attached. The mark stays stamped NaN and marks(100, 100) omits it, although it should be stamped at the first sync. Attaching and moving a mix later can instead stamp it at that later time.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: first-sync mark initialization runs only when a mix moves
- confidence: sure

## A sync at the same timestamp skips changes waiting for that sync
- where: src/engine/time/transport/transport.ts:395 (Transport.syncAt)
- scenario: Sync a mix at 100, read inert as true, cue a voice without a start, then sync again at 100. The voice remains pending because neither moved nor lands is true. A later sync at 116 starts it at 116, although it was due to start at the first sync after the cue.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: held-frame work requires host time to change
- confidence: sure

## Tape pruning can discard the next representable timestamp
- where: src/engine/time/transport/stamps.ts:8 (above)
- scenario: For a frame stamp of 1.5, above rounds to two representable steps above 1.5. If the next redo call was stamped at exactly one step above 1.5, the transport's prune cutoff excludes that call even though the current frame only subsumes calls through 1.5.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: relative epsilon is not an exact successor operation
- confidence: likely

## Forward syncs under a history drive omit played time
- where: src/engine/time/transport/transport.ts:338 (Transport.syncAt)
- scenario: Run a history-enabled mix backward, set its rate positive while there are recorded calls ahead, and sync while it plays forward through those calls. The mix clock advances, but played does not increase by the advance capped by maxDt. Consumers using differences in played miss the forward time.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: the drive returns before sync's played accounting
- confidence: sure

## A shared transport marks some mixes asleep even when inert returns false
- where: src/engine/time/transport/transport.ts:254 (Transport.inert)
- scenario: In join order, put a resting mix before an actively animating mix. Reading transport.inert returns false, but reading the first member's inert has already marked it asleep. A subsequent untimed cue on the first mix waits for the next sync's time instead of starting at the current mix time. A transport rate write is likewise deferred for both mixes. Reversing join order avoids both effects.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: short-circuiting aggregate check invokes per-mix sleep side effects
- confidence: sure

## A sleeping mix accepts an unsupported negative rate and throws on its next sync
- where: src/engine/time/transport/transport.ts:737 (Transport.ramp)
- scenario: Sync an ordinary mix without history and read inert as true. Assign rate = -1. The assignment succeeds and the getter reports -1, but the next sync throws when it applies the queued change. The same assignment on an awake mix is rejected immediately.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: queuing precedes negative-rate support validation
- confidence: sure

## A fixed held step disappears at large finite host timestamps
- where: src/engine/time/transport/stamps.ts:5 (HELD)
- scenario: Sync a taped transport at a finite timestamp of 2 ** 44, then rebase and sync again. Adding HELD rounds to the same host time. An ordinary call before the rebase and one after it can share a tape stamp despite belonging to separate frames, so a seek cannot reliably distinguish them. Jumps rely on the same fixed increment.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts, src/engine/history/seek/seek.ts
- size: design
- cause: fixed increment is smaller than the host timestamp's spacing
- confidence: sure

## Replaying a drop leaves the restored mix marked as syncing
- where: src/engine/time/transport/transport.ts:305 (Transport.sync)
- scenario: Drop a mix under history, seek back to restore it, then sync across the recorded drop. Replay splices it out of the same array the finally block uses to clear syncing. Seek back to restore it again and cue before syncing. Its stale syncing flag suppresses the onWake notification that could have scheduled that sync and marks the cue as inside a sync.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: sync cleanup iterates mutable membership instead of the mixes it flagged
- confidence: sure

## Dropping a sleeping mix leaves its input wake subscription active
- where: src/engine/time/transport/transport.ts:195 (Transport.drop)
- scenario: Sleep a mix with a steady level weight, subscribe to wake, then drop it. Changing the level afterward still reaches the dropped mix through the global sleepers set and can wake its former transport. With the dropped mix retained by the caller, subsequent drops can leave more inactive subscriptions in that set.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: drop skips sleep subscription teardown
- confidence: sure

## Marks accumulate on a transport that syncs without members
- where: src/engine/time/transport/transport.ts:404 (Transport.syncAt)
- scenario: Use a transport as a standalone clock with a finite in-memory history and no store. Announce a named mark at each sync after the first. Even after the horizon advances past old marks, the announced array and marks queries retain them indefinitely. The only in-memory mark eviction runs when a member moves.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: transport-owned mark eviction depends on an attached mix
- confidence: sure

## A motion change undone in its sleep can be retimed by a later seek
- where: src/engine/time/transport/doze.ts:84 (wakeMotions)
- scenario: Retarget a previously probed resting motion without an explicit time, then seek back before the retarget without syncing out of the sleep. Seek forward partway toward the recorded retarget. The motion rewind has removed the pending change, but the sleep queue still holds it. Waking processes that item and retime updates its tape payload even though it is no longer in the motion. When replay reaches the retarget, it uses the stray wake time.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/values/motion/laws/changes.ts
- size: function
- cause: seek rewind leaves queued wake records for discarded motion changes
- confidence: likely

## Paused transports keep growing their tape after held frames expire
- where: src/engine/time/transport/transport.ts:412 (Transport.syncAt)
- scenario: Hold a transport's rate at zero with finite history and no store, keep syncing, and repeatedly update a voice. Old held frames expire by host time, but the tape and stamp map keep growing for the duration of the pause because the mix-time pruning watermark never advances.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: function
- cause: tape pruning ignores the host-time expiry of held frames
- confidence: sure

## A rate change from a sync callback can be overwritten by an older sleeping rate change
- where: src/engine/time/transport/transport.ts:313 (Transport.sync)
- scenario: While a mix sleeps, request a positive rate change, then have a booker's take callback set a different rate during the waking sync. The callback's rate applies immediately because syncing disables deferral. After it returns, unheld applies the older request and overwrites the callback's newer rate.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: pending rate flush runs after callbacks that can write the rate
- confidence: sure

## Waking an already sampled retarget can reverse its order with an explicit change
- where: src/engine/time/transport/doze.ts:96 (wakeMotions)
- scenario: On a resting motion whose subject was met in an earlier frame, sync at 100 and read inert before probing that frame. Make an untimed retarget and probe so it commits at the old time. Queue another retarget explicitly for the subject's time corresponding to 150, then wake at 200. The slept retarget should execute after the explicit one. Instead, retime moves the already committed stretch in place. Without history, the pending explicit retarget subsequently replaces that stretch, leaving the explicit target last.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: design
- cause: retiming an applied stretch changes its timestamp without reapplying changes in order
- confidence: likely

## Calls made in distinct frames at the same host timestamp share stamp metadata
- where: src/engine/time/transport/stamps.ts:49 (Stamps.mint)
- scenario: Sync at 100 and record three calls, with another sync at 100 between the second and third. The second and third both write the key "100 100". Replay reads the third call's frame for the second too, collapsing the recorded frame boundary. This loses the frame separation promised for equal-time syncs.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts
- size: design
- cause: two adjacent host timestamps do not uniquely identify a tape entry
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 15 findings, files read: 3 -->
