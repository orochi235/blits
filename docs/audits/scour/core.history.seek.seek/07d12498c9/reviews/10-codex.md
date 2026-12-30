## A failed forward seek reattaches a mix already dropped in the starting frame
- where: src/engine/history/seek/seek.ts:426 (seekTo)
- scenario: Sync a shared history transport, drop one mix, and, before the next sync, seek forward with another mix whose span fit throws during the move. The rollback calls `backTo` at the starting frame's exact time. That runs `undrop(seq, true)` and reattaches the mix dropped before the seek, even though the tape cursor is restored to a point after its drop. The transport should keep the membership it had when the seek began.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: failed-seek rollback uses exact-rewind drop semantics
- confidence: sure

## A failed forward seek discards the grid held over the tape
- where: src/engine/history/seek/seek.ts:353 (seekTo)
- scenario: Seek back on a taped mix with calls ahead, write a grid over the tape, then seek forward into a throwing span fit or a one-shot tape redo failure. The seek throws and restores its starting frame, but the held grid was released before replay and is never restored. A probe at the restored time can now sample a different cell.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: held grid discarded outside the rollback boundary
- confidence: sure

## A paging failure during seek cleanup leaves the new clock with the old offset
- where: src/engine/history/seek/seek.ts:434 (seekTo)
- scenario: Enable a history store, then seek forward far enough that a finished voice or a departed subject needs paging. If the store's synchronous `page` throws, as in the failure setup in `test/engine/history/paging-frames.test.ts`, the deferred `forget` throws after `now` and the frame have moved. It skips the host-offset update, jump recording, and seek notification. For example, after seeking at rate 1 from 100 to 500, a subsequent sync at host time 110 can read 110 instead of continuing at 510. The clock needs to be consistent after the throw.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/effects.ts
- size: function
- cause: fallible deferred cleanup runs before clock finalization and outside rollback
- confidence: sure

## One throwing deferred effect strands later voice promises
- where: src/engine/history/seek/effects.ts:12 (finish)
- scenario: On a shared transport, the first mix has a history record to page during a forward seek. The second mix has a voice the same seek finishes, and the caller already holds its `done` promise. The first mix's deferred `forget` runs before the second mix's deferred promise settlement. If the store throws, iteration stops and the second voice is already marked finished with its settlement still pending. Further playback does not resolve that promise.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: deferred effect dispatch stops at the first throw
- confidence: sure

## Deferred seek paging runs patch packing outside the read guard
- where: src/engine/history/seek/seek.ts:434 (seekTo)
- scenario: A stateful patch has a `pack` callback and a departed subject due to page during a forward seek. On a normal move, `forget` runs inside `move` with `readDepth` set. On a forward seek it runs after `move` has exited. A `pack` callback that calls `cue` on that mix can therefore change it during paging and before the seek finalizes. The callback should get the same mutation refusal as during ordinary playback.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: deferred forgetting outlives the move's read guard
- confidence: sure

## A grid can age an owner leap out before its frame expires
- where: src/engine/history/seek/leaps.ts:27 (surviving)
- scenario: Use a 100 ms grid from 0 and 100 ms of history. At clock time 190, seek a span forward across a pending child's start. Allow a sync at 210 to start the child, then seek the same span forward again at 220. The earlier leap was stamped with sampled time 100, so the second leap drops it against a transport cutoff of 120 even though the frame at 190 is still seekable. Seeking back to that numbered frame can restore the child as started instead of waiting for the next move.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: sampled time compared with an unrounded transport history cutoff
- confidence: likely

## A store cut failure interrupts both the rewind and its recovery
- where: src/engine/history/seek/seek.ts:455 (seekTo)
- scenario: Sync a transport with a history store to 500, then seek back to its retained frame at 450 while the store's synchronous `cut` fails. The first `backTo` has already changed the clock and discarded newer in-memory frames when the store throws. The catch runs `backTo` again, which calls the same failing store before the catch can tick, pin, or rebase the restored clock. If the store becomes writable and the host next syncs at 510, the stale offset can carry the clock to 510 rather than 460.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: recovery repeats the failing external cut after mutating live state
- confidence: sure

## Files read

src/engine/history/seek/effects.ts
src/engine/history/seek/entry.ts
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 7 findings, files read: 4 -->
