## A seek from a drop cancellation leaves the dropped mix's other bookings queued
- where: src/engine/time/transport/transport.ts:759 (unbook)
- scenario: Put one mix with two bookers on a history-free shared transport and sync until both bookers have future work queued. Drop the mix. If the first booker's cancellation callback seeks the now-empty transport, the seek succeeds and increments the generation. The seek has no members to unbook, and the drop skips the second booker when it resumes. Its queued work still plays even though its mix was dropped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek generation guard also aborts drop cleanup
- confidence: sure

## A committed paging failure during forward drive counts playback twice
- where: src/engine/time/transport/transport.ts:683 (cutShort)
- scenario: Use stored history, reverse a transport, then drive it forward while recorded calls remain ahead. If a forward drive seek lands successfully but the history store throws while paging, the drive counts the advance before invoking the seek's notification continuation. That continuation reports the paging error, and the sync's committed-error handler counts the same advance again. For an uncapped mix an advance of 20 ms adds 40 ms to played.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/drive.ts
- size: function
- cause: both the drive and the sync error handler account for committed movement
- confidence: sure

## Syncs count playback for a mix before its historical join
- where: src/engine/time/transport/transport.ts:706 (played)
- scenario: Sync a shared transport with a tape to 200 ms, create a second mix directly on it, then seek to 50 ms. Sync forward to 75 ms without making a call that branches the tape. The second mix remains in members for a later landing and t.has(second) is false throughout this interval, but its played increases by 25 ms. It should accrue playback only from its join at 200 ms.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/joined.ts
- size: function
- cause: playback accounting uses physical membership for joins already on the timeline
- confidence: sure

## A nested sync clears the outer sync's callback guard
- where: src/engine/time/transport/transport.ts:666 (syncChecked)
- scenario: In a booker's take callback, call sync once on the same shared transport, then cue a voice on a quiet sibling mix. The nested sync clears both the transport's and sibling's syncing flags in its finally. The cue fires the sibling's onWake while the outer sync is still inside the take callback, although onWake promises it never fires during sync.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nested sync resets outer sync state
- confidence: sure

## Shortening history while parked leaves member history resident
- where: src/engine/time/transport/transport.ts:1218 (historyMs setter)
- scenario: With long history, run a mix through many finished voices, then stop syncing and set historyMs to 0 to release the old history. The setter sheds transport history but leaves the expired voices in each mix's gone list and does not prune its other member history. The retired voices and their data stay referenced for as long as the mix remains parked, despite the documented immediate release.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: function
- cause: the setter runs transport pruning without member pruning
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 5 findings, files read: 1 -->
