## Tape pruning loses the first retained call's frame
- where: src/engine/time/transport/stamps.ts:58 (Stamps.of)
- scenario: Record calls at host times 100 and 300, then let history prune the first call while it still retains the second. Seek to a retained frame before 300 and replay forward. The first retained call now has a predecessor stamp of negative infinity, but its metadata is still indexed under `100 300`. Replay treats the call as unsynced and can apply it before 300.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts
- size: function
- cause: metadata key depends on a pruned predecessor
- confidence: sure

## Two calls across syncs at the same timestamp share one frame stamp
- where: src/engine/time/transport/stamps.ts:53 (Stamps.mint)
- scenario: Sync at 100, record a call, sync at 100 again, record a second call, sync again at 100, and record a third. The second and third both use key `100 100`. The third overwrites the second's frame number, so a replay groups those calls in one frame although the host advanced the frame between them.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/history/seek/seek.ts
- size: design
- cause: host timestamps used as call identities
- confidence: sure

## Branches recorded at the same host time overwrite each other's stamp metadata
- where: src/engine/time/transport/stamps.ts:53 (Stamps.mint)
- scenario: Record a jump seek, seek back before it, then make a different jump seek from the same frame. Both jumps have the same predecessor and the same host stamp because each advances host time by `HELD`. Switch to the first tape branch. Its jump is replayed using the second jump's mix time.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/history/seek/seek.ts
- size: design
- cause: stamp key lacks branch or entry identity
- confidence: sure

## An unsupported reverse rate throws on the next sync instead of on assignment
- where: src/engine/time/transport/transport.ts:737 (Transport.ramp)
- scenario: Sync a mix without history, read `inert` after it comes to rest, and assign `mix.rate = -1`. The assignment succeeds and the getter reports -1. The next animation frame advances the mix and then throws when it applies the deferred rate. The same assignment while awake throws immediately.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: sleep deferral bypasses reverse rate validation
- confidence: sure

## A sync at the same timestamp leaves sleeping changes pending
- where: src/engine/time/transport/transport.ts:395 (Transport.syncAt)
- scenario: Pause a mix, sync at 100, read `inert`, and set its rate back to 1. Sync again at 100. With neither host nor mix time moving, this sync skips `move`, so the mix stays asleep and `unheld` defers the rate again. A later sync at 200 applies the new rate only then, losing the first 100 ms of resumed playback.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: line
- cause: unchanged timestamps skip waking a stirred mix
- confidence: sure

## An empty transport keeps a pre-sync announcement invisible
- where: src/engine/time/transport/transport.ts:397 (Transport.syncAt)
- scenario: Create a transport without mixes, announce a named score mark without `at`, then sync at 100. The announcement keeps its NaN host timestamp because only a member's `moveTo` resolves it. `marks(0, 200)` omits it, and a mix added later can resolve it at the wrong frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: shared mark initialization depends on a member move
- confidence: sure

## Replaying exactly at a sync leaves an empty transport's time stale
- where: src/engine/time/transport/transport.ts:388 (Transport.syncAt)
- scenario: On a transport with a tape and no mixes, sync at 0 and 100, announce a mark at 100, sync at 200, then seek to 0. Sync at host timestamp 300, which maps to recorded host time 100. Replay begins its frame at 100 and plays the announcement, so `begun` is true. No member move updates `now`, and the sync skips its own assignment, leaving `now` at 0.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: replay advances the frame without advancing the transport clock
- confidence: sure

## Rebase-only clock segments accumulate past bounded history
- where: src/engine/time/transport/transport.ts:353 (Transport.syncAt)
- scenario: Use a transport with a tape and finite in-memory history and no store. Repeatedly rebase before resuming frames, with enough running time between resumes for old frames to pass out of history. Every rebase appends a pace segment. Sync prunes frames and tape entries, but without a store or subsequent rate writes it never sheds the pace segments.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: appending pace segments bypasses history pruning
- confidence: sure

## Dropping a mix leaves its future bookings scheduled
- where: src/engine/time/transport/transport.ts:199 (Transport.drop)
- scenario: A mix's booker schedules a hit 100 ms ahead and returns a cancellation handle. Drop the mix before the hit. The mix leaves the sync loop, so its booker will neither reconcile the booking nor cancel it. The external hit can still fire after the mix has stopped.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: detach skips booking cleanup
- confidence: sure

## A reverse drive predicts arrival at times below its history floor
- where: src/engine/time/transport/transport.ts:718 (Transport.when)
- scenario: Sync at 0 and 100 with replayable history, set the transport rate to -1, and ask `when(-50)`. It returns host time 250, but `time(250)` is 0 and syncing there stops the drive at 0. The clock can never reach -50 in this run.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: line
- cause: inverse drive calculation ignores the history floor
- confidence: sure

## Waking after a backward seek retimes a motion change the seek removed
- where: src/engine/time/transport/doze.ts:94 (wakeMotions)
- scenario: With history and a tape, sync at 400 and 1000 with an already settled tween whose subject has been probed. Read `inert`, retarget at 1000, then seek to 500 before the next sync. The seek rewinds the motion and moves from the saved frame at 400 to 500, but the pending sleep list still contains the removed retarget. Its voice still exists, so wake retimes the removed change and its tape payload to voice time 500. Replaying the host call at 1000 then starts the tween in the past and can show it already finished.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/values/motion/laws/changes.ts
- size: function
- cause: deferred motion changes survive a rewind past their originating frame
- confidence: sure

## A resting member delays rate changes for a shared transport that is still playing
- where: src/engine/time/transport/transport.ts:737 (Transport.ramp)
- scenario: Join an empty mix first and a mix with a running voice second. Sync and read the shared transport's `inert`, which marks the first mix asleep before returning false because the second is active. Set the transport rate to 0. Its rate getter reports 0 immediately, but the next sync advances the running voice at the old rate before applying the pause.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: one member's sleep flag stands in for transport-wide sleep
- confidence: sure

## Transport marks still lists announcements from a dropped mix
- where: src/engine/time/transport/transport.ts:240 (Transport.marks)
- scenario: Have a member announce a named score mark at host time 100, then drop that member. Query `transport.marks(0, 200)`. The transport still lists the mark with the dropped mix's name because announcement collection reads the shared list without checking whether its originating slot is attached.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: announcement enumeration ignores membership
- confidence: sure

## The tape prune cutoff can skip a representable timestamp
- where: src/engine/time/transport/stamps.ts:11 (above)
- scenario: A frame begins at host time `1.5000000000000002` with last recorded stamp `1.5`. A call made in that frame is stamped `1.5000000000000002`. When this frame becomes the pruning boundary, `above(1.5)` rounds to `1.5000000000000004`, so pruning deletes the call in the boundary frame along with older calls.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: relative epsilon can round up by two representable steps
- confidence: sure

## Applying a deferred rate can fire a second wake from inside sync
- where: src/engine/time/transport/transport.ts:313 (Transport.sync)
- scenario: Pause a mix, sync it, read `inert`, then set its rate to 1. The write fires `onWake` and schedules a sync. That sync clears the stir and wake flags, clears `syncing`, then calls `unheld`. Applying the rate stirs the mix again and fires `onWake` before sync returns. A host that schedules a frame from the wake listener can schedule an extra frame.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: deferred rate applies after sync notification guards are cleared
- confidence: sure

## A dropped sleeping mix can still wake its former transport
- where: src/engine/time/transport/transport.ts:199 (Transport.drop)
- scenario: Read a mix with a frozen voice and a level-controlled weight as inert, then drop the mix while holding a reference to it. Change the level while the rest of the transport is stopped. The dropped mix remains registered as a sleeping input consumer, so its `nudge` can notify its former transport and wake the host loop.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: detach leaves the sleeping input subscription active
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 16 findings, files read: 3 -->
