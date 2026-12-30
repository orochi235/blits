## A held mix can retain expired gone groups indefinitely
- where: src/engine/voice/gone/gone.ts:185 (expireGone)
- scenario: With history enabled, pause the mix and let a finite voice naming more than 4096 subjects retire during the hold. Drop a subject the voice named while it is in gone history so the gone index creates a sparse listing. Keep syncing at rate 0 after the retire frame ages out. The held sync can expire the last gone voice through forgetHeld without running move, so its dead group and its sparse subject references remain in the index. Subsequent idle syncs skip forgetHeld once gone is empty and never sweep those listings.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/time/transport/transport.ts
- size: function
- cause: idle expiration queues dead groups without scheduling their sweep
- confidence: likely

## Gone expiration uses the sampled time to find transport frames during a pause
- where: src/engine/voice/gone/gone.ts:132 (expireGone)
- scenario: Set a mix grid to 100 ms and a history window of 100 ms. Pause the transport at 150 ms, when the mix samples at 100 ms, and finish a voice during the pause. The voice's reachedTo is 100 ms but its doneSeq belongs to a transport frame at 150 ms. Continue syncing until those early 150 ms frames age out. The numeric cutoff is at most 50 ms, and firstAt(100) either finds an older frame or returns undefined. The expired voice stays in gone for the rest of the pause and never reaches the store if it is pageable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sampled voice time used as an exact transport frame key
- confidence: sure

## In-memory expiration can discard a voice before its retirement frame leaves history
- where: src/engine/voice/gone/gone.ts:134 (expireGone)
- scenario: Use a 100 ms grid and 180 ms of taped history without a store. Sync through 150 ms with a voice playing, then sync to 190 ms and call its handle's fade with over: 0. Retirement is decided at the 190 ms transport frame but reachedTo is the sampled time of 100 ms. At a sync to 300 ms, the history cutoff is 120 ms, so the voice is removed from gone despite the 150 ms frame still being seekable. Seeking to 150 ms should restore the playing voice. The rewind builds its candidates from cued and gone and no longer has the voice to restore.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts, src/engine/voice/fade.ts
- size: design
- cause: sampled retirement time compared to the transport history cutoff
- confidence: sure

## Files read

src/engine/voice/gone/filed.ts
src/engine/voice/gone/gone.ts

<!-- done: 3 findings, files read: 2 -->
