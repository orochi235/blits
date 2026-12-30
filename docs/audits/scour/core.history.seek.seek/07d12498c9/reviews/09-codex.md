## A failed forward seek reattaches a mix dropped before the seek began
- where: src/engine/history/seek/seek.ts:426 (seekTo)
- scenario: Put two mixes on a transport with history, sync to 50, and call transport.drop(first) in that frame. Make the second mix's span fit throw during a forward seek, as in the forward-seek rollback test. Rollback calls backTo at the exact saved frame, so undrop reattaches the first mix and removes its drop record even though the saved tape depth includes the drop. The transport should still contain only the second mix.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: rollback uses the exact-frame seek rule for drops
- confidence: sure

## A failed seek discards a grid the host set over recorded playback
- where: src/engine/history/seek/seek.ts:353 (seekTo)
- scenario: Rewind with calls still ahead, set the mix grid to 20 ms, then seek forward to a frame where a span fit throws. The seek releases the held grid before saving rollback state. The clock returns to its old time with the recorded grid, so subsequent probes sample different times even though the seek failed.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: held grids released before the rollback boundary
- confidence: sure

## Preparing a paged frame by number leaves the hold's seek reach at the memory floor
- where: src/engine/history/seek/entry.ts:60 (reachOf)
- scenario: With a memory store and 100 ms history, sync at 0, 20, 500 and 1000. Prepare the paged frame at 20 by number and read hold.reach. The numbered preparation loads from -Infinity and keeps that as loaded.t. reachOf tests -Infinity as a seek time, which is refused, then reports the memory floor even though hold.seek(20) can already land. The reported reach should reflect the prepared frames.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: preparation query bound used as a seekable timestamp
- confidence: sure

## A paging error during seek completion can strand a later mix's done promise
- where: src/engine/history/seek/effects.ts:12 (SeekEffects.finish)
- scenario: On a shared transport, seek far enough forward that the first mix pages an expired voice and the second mix completes a voice. Have the store's synchronous page call throw once, as covered for gone-list paging in test/engine/voice/gone/gone.test.ts. The first mix's deferred forget throws before the second mix's deferred completion runs. The second voice is already marked finished and donePending stays set, leaving its done promise pending even after playback resumes. Seek finalization needs to settle or unwind every deferred completion.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: deferred effect dispatch stops on the first exception
- confidence: sure

## A store cut error can leave the transport without its current history frame
- where: src/engine/history/seek/seek.ts:544 (backTo)
- scenario: With a store, sync at 0 and 100, then seek to 0 while the store's synchronous cut is failing. backTo removes the frame at 100, then cut throws. The fallback repeats the cut before it can create a replacement frame. Once the store recovers, a forward seek reads before.end from an undefined frame because transport.seq still names the removed frame. A failed cut should leave a coherent current frame so playback can recover.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: live frames truncated before fallible store cut
- confidence: sure

## Files read
src/engine/history/seek/effects.ts
src/engine/history/seek/entry.ts
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 5 findings, files read: 4 -->
