## A mark announced before the first sync never lands on an empty transport
- where: src/engine/time/transport/transport.ts:780 (announce)
- scenario: Create a transport without members, announce a named score mark without an explicit timestamp, then sync at 100. The mark keeps a NaN host time and is missing from marks(100, 100); it should land at the first sync.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: pending mark initialization runs only when a member moves
- confidence: sure

## A bare clock never retires its old announcements
- where: src/engine/time/transport/transport.ts:429 (Transport.syncAt)
- scenario: Repeatedly sync and announce named marks on a transport with no mixes, no store, and a finite history window. Every old mark survives and every marks query still scans them even after they leave the history window.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: announcement pruning is tied to the last member moving
- confidence: sure

## A negative rate without a tape throws on sync after the setter accepts it
- where: src/engine/time/transport/transport.ts:737 (Transport.ramp)
- scenario: Sync a mix without history, read inert as true, then set its rate to -1. The setter queues the rate and reports success. The next sync moves the clock and then throws from unheld when it applies the invalid rate. The setter should reject the invalid request immediately.
- evidence: read
- severity: medium
- size: function
- cause: reverse playback validation happens after sleep deferral
- confidence: sure

## A repeated timestamp defers a queued rate past its promised sync
- where: src/engine/time/transport/transport.ts:325 (Transport.unheld)
- scenario: Sync an idle mix at 100, read inert as true, set rate to 0, and sync again at 100. No member moves so it stays asleep, and unheld queues the rate again. The next sync at 116 advances mix time to 116 at the old rate before pausing, although the rate was due at the preceding sync.
- evidence: read
- severity: medium
- size: function
- cause: applying the deferred rate goes back through the sleep check
- confidence: sure

## A transport inert check can put one mix to sleep while the transport keeps running
- where: src/engine/time/transport/transport.ts:254 (Transport.inert)
- scenario: Join an empty mix A before a continuously looping mix B. Sync at 100 and read transport.inert. It returns false but marks A asleep. Cue A with no start time before the sync at 116. A begins at 116, although the only inert check returned false and the transport continued syncing. Swapping the join order starts A at 100.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: short-circuit aggregation calls member getters with sleep side effects
- confidence: sure

## Applying a queued rate can notify onWake while sync is still running
- where: src/engine/time/transport/transport.ts:313 (Transport.sync)
- scenario: Sync an idle mix, read inert as true, and set rate to 0. The setter wakes the loop. The next advancing sync moves the mix, clears stirred and syncing, then applies the pending rate. That stirs the mix again and calls onWake from inside sync, contrary to the Mix.onWake contract.
- evidence: read
- severity: medium
- size: function
- cause: deferred rate application runs after the sync guard is cleared
- confidence: sure

## A dropped mix's announcement remains visible in live transport marks
- where: src/engine/time/transport/transport.ts:199 (Transport.drop)
- scenario: Sync at 100, have a member announce an unnamed mark, and drop the member. The transport still returns that mark from marks(100, 100), even without history, although live marks exclude dropped mixes. A historical projection before the drop should still be able to see it when history is enabled.
- evidence: read
- severity: medium
- fix: src/engine/marks/marks.ts
- size: function
- cause: announcements are held separately from member lists and stay visible after a drop
- confidence: sure

## A dropped sleeping mix still wakes in response to signal input
- where: src/engine/time/transport/transport.ts:199 (Transport.drop)
- scenario: Pause a transport with a live voice weighted by a level signal, sync, and read inert as true so the member waits for signal changes. Drop that member, then change the level. The signal still calls the dropped member's nudge and fires its onWake callbacks, although it will never receive another sync without being restored.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: drop leaves the signal sleep subscription registered
- confidence: sure

## A sync leaves a member dropped during replay marked as syncing
- where: src/engine/time/transport/transport.ts:306 (Transport.sync)
- scenario: Record a member drop, seek to before it, and sync past it to replay the drop. The saved members array is spliced in place, so the finally loop skips the dropped member. Seek back before the drop again; the restored member still has syncing set, suppressing its wake callbacks and sleep deferral until another transport sync reaches it.
- evidence: read
- severity: medium
- size: function
- cause: sync cleanup iterates the same mutable array replay changes
- confidence: sure

## A replay landing on the sync timestamp leaves an empty transport's clock behind
- where: src/engine/time/transport/transport.ts:388 (Transport.syncAt)
- scenario: On an empty transport with a tape, sync at 0 and 100, announce a mark at 100, then sync at 200. Seek to 0 and sync at host timestamp 300, which maps to 100. Replay begins the frame at 100 but has no member to update now. The sync skips its own move and now still reads 0 instead of 100.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: function
- cause: replay is assumed to advance the shared clock through a member move
- confidence: sure

## The first retained tape call loses its frame after pruning
- where: src/engine/time/transport/stamps.ts:58 (Stamps.of)
- scenario: Record calls at host times 100 and 200 with an intermediate frame at 150. Advance until the pruning boundary is that intermediate frame and the tape drops the call at 100. Seek back to 150. The first retained call still has its stamp indexed under predecessor 100, while replay looks it up with predecessor -Infinity. It gets the unsynced fallback and replays before its original time, for example on a sync to 160.
- evidence: read
- severity: high
- fix: src/engine/time/transport/transport.ts, src/engine/history/tape/tape.ts
- size: function
- cause: stamp lookup requires a predecessor that the tape has evicted
- confidence: sure

## Calls in consecutive sync frames overwrite each other's stamp at a repeated host time
- where: src/engine/time/transport/stamps.ts:53 (Stamps.mint)
- scenario: After a sync at 100, record two separate calls. Sync at 100 again and record a third call. The second and third entries both use the stamp key "100 100", so replay sees the third call's frame for both and begins the later frame before the second call instead of between them.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts, src/engine/time/transport/transport.ts
- size: design
- cause: a timestamp pair is not a unique tape entry identity
- confidence: sure

## Tape pruning can discard a call at the next representable host timestamp
- where: src/engine/time/transport/stamps.ts:8 (above)
- scenario: With a frame whose last call stamp is 1000, record a call in a later frame stamped 1000.0000000000001. When the earlier frame becomes the pruning boundary, above(1000) returns 1000.0000000000002. The later call falls strictly below the cutoff and disappears even though it is ahead of the boundary frame.
- evidence: read
- severity: low
- size: function
- cause: an epsilon-scaled addition can advance by two representable numbers
- confidence: sure

## Waking can retime a motion call that a seek already took back
- where: src/engine/time/transport/doze.ts:96 (wakeMotions)
- scenario: With history, let a met motion voice settle, read inert, and retarget it without a time. Before the waking sync, seek back to a frame where the voice already existed but the retarget did not. When that seek moves the mix, wakeMotions still finds the voice by ID and calls retime on the removed change. Retime rewrites the tape's linked copy even though the change is absent from the live motion, so the old future replays with a time computed from the seek destination.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/values/motion/laws/changes.ts
- size: function
- cause: deferred motion changes survive the rewind that removes them
- confidence: sure

## A same-timestamp sync leaves a sleeping cue pending
- where: src/engine/time/transport/transport.ts:395 (Transport.syncAt)
- scenario: Sync an empty mix at 100, read inert as true, and cue a finite patch without an explicit start. Sync at 100 again. The member is stirred but never moved, so the cue stays pending. On a later sync at 116 it starts at 116, though its first sync after the cue was at 100.
- evidence: read
- severity: medium
- size: function
- cause: the move gate ignores waiting work when the host timestamp repeats
- confidence: sure

## Dropping a mix leaves its future bookings active
- where: src/engine/time/transport/transport.ts:199 (Transport.drop)
- scenario: Use a mix's booker to schedule an audio event ahead of its mark and return a cancel callback. Drop the mix before that mark. The booker no longer receives syncs, and the pending event fires on the outside clock instead of being canceled when its mix leaves.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: drop detaches the mix without retracting its pending bookings
- confidence: sure

## One booker dropping its mix skips the next member's bookers
- where: src/engine/time/transport/transport.ts:437 (Transport.syncAt)
- scenario: Join A before B, give both bookers, and have a take callback on A drop A after scheduling its last event. Splicing A from the array being iterated shifts B into the already visited slot. B misses the sync's booking window and can miss an event if its next sync lands past the late allowance. The driven sync has the same traversal.
- evidence: read
- severity: medium
- size: function
- cause: booking callbacks can splice the live member array during traversal
- confidence: sure

## Repeated rebases keep an unbounded pace log under finite history
- where: src/engine/time/transport/transport.ts:352 (Transport.syncAt)
- scenario: Run a transport with a tape, a short history window, and no store. Keep advancing frames and rebase on each resume from a gap. Every rebase adds pace entries. Even after frames and tape entries age out, the pace log keeps growing unless a separate rate change happens to shed it.
- evidence: read
- severity: medium
- size: function
- cause: the rebase path appends pace entries without applying the retention boundary
- confidence: sure

## A forward-driven sync does not count toward Mix.played
- where: src/engine/time/transport/transport.ts:339 (Transport.syncAt)
- scenario: On a mix with a tape, seek back before a recorded call and set rate to 1 while that call lies ahead. Sync forward by 16 ms without reaching the call. The driven path advances mix time by 16 ms but bypasses the played increment. Mix.played should include the positive sync delta, subject to maxDt.
- evidence: read
- severity: medium
- size: function
- cause: the drive path returns before shared elapsed accounting
- confidence: sure

## Reading ahead writes a subject's deferred fade into the live voice
- where: src/engine/time/transport/doze.ts:61 (wakeVoice)
- scenario: Let a voice rest, read inert as true, and request a fade of one subject over 100 ms. Without syncing, project ahead on a mix with no tape. The projection copies the ramp object but writes it into the parts map it shares with the live voice. The real waking sync then sees waking already cleared and leaves the fade anchored to the projection time instead of the sync time.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/ahead.ts
- size: function
- cause: copying the ramp does not isolate the map entry that holds it
- confidence: sure

## Reverse playback keeps a negative rate when it lands exactly on the history boundary
- where: src/engine/time/transport/transport.ts:457 (Transport.driven)
- scenario: Start history at 0, sync to 100, set rate to -1, and sync at 200. The drive reads exactly 0, so the strict comparison skips resetting its rate. The clock is already at its earliest reachable time but still reports -1 until a later sync attempts to cross the boundary.
- evidence: read
- severity: low
- size: line
- cause: the stop check detects crossing but omits exact arrival from above
- confidence: sure

## A rebase can reuse its previous tape timestamp
- where: src/engine/time/transport/transport.ts:351 (Transport.syncAt)
- scenario: Use a finite host timestamp of 17592186044416 (2^44) with a tape, then rebase and sync at a later host timestamp. Adding HELD rounds back to the previous logical host time, so calls recorded after the rebase can share a tape timestamp with calls before it. A seek by frame can then leave the later calls applied when it restores the earlier frame.
- evidence: read
- severity: low
- fix: src/engine/time/transport/stamps.ts
- size: function
- cause: the fixed held step can be smaller than the spacing between host timestamps
- confidence: sure

## Files read

src/engine/time/transport/doze.ts
src/engine/time/transport/stamps.ts
src/engine/time/transport/transport.ts

<!-- done: 22 findings, files read: 3 -->
