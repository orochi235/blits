## A sync that straddles a running ramp's peak can drop a late hit
- where: src/engine/time/transport/book.ts:383 (Book.scan)
- scenario: Cue a 400 ms voice at rate 1 with a hit at voice ms 49, ramp to -1 over 200 ms, and sync at host 0 and 120 with ahead 20 and late 100. The hit crosses near host 86, within the late window. The still-active ramp peaks at host 100, before the interval passed to furthest. The voice reads 48 at 120 and 42 at 140, so the scan misses the hit.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book-items.ts
- size: function
- cause: active peaks checked only from the current sync forward
- confidence: sure

## A voice that retires before its first booking scan loses all its late hits
- where: src/engine/time/transport/book.ts:317 (Book.hits)
- scenario: Sync an existing booker, cue a 200 ms one-shot voice with a hit at 150, then stall until a sync at 240 with late 100. The voice is retired before the booker runs. Its hit is only 90 ms late, but the retired scan skips the voice because it never had a track.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: retired scan requires a preexisting track
- confidence: sure

## An outside-clock jump can replay an already played booking
- where: src/engine/time/transport/book.ts:282 (Book.marks)
- scenario: With both clocks at zero, book a hit and a mark for host and outside time 100. At the next sync, host time is 20 and the external clock has jumped to 120. The new estimated offset moves both bookings, so the scan cancels and takes them again even though the external clock has already passed 100.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: ordinary retiming tests whether a booking played using its old host deadline
- confidence: sure

## A distant grid boundary can spin the ticker's timer
- where: src/engine/time/transport/ticker.ts:125 (sleepUntil)
- scenario: A Ticked object returns its next scheduled change three days away. The delay exceeds the signed 32-bit timer maximum. On Node it becomes a 1 ms timeout. With grain 'timer', the early frame guard then requests frames at the ticker's normal cadence until the distant boundary instead of sleeping toward it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: unbounded delay passed to setTimeout
- confidence: sure

## A failed wake subscription leaves a ticker entry that cannot be removed
- where: src/engine/time/transport/ticker.ts:204 (ticker.add)
- scenario: Add a custom Ticked whose onWake throws during registration, then add a healthy mix. The failed mix stays in mixes without a registration or remove callback. It is never synced but a non-inert failed mix with no next method forces the loop to keep running every frame.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: mix published before subscription succeeds
- confidence: sure

## A throwing wake unsubscribe leaves the removed mix syncing
- where: src/engine/time/transport/ticker.ts:216 (ticker.add remove callback)
- scenario: A custom Ticked returns an unsubscribe that throws during cleanup. Calling its last remove decrements the count to zero and marks the remover called, then the throw bypasses deletion from both ticker collections. The mix still syncs, and retrying the remove is a no-op.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: ticker state cleaned up only after user callback returns
- confidence: sure

## A mix seek retracts bookings the outside clock has already played
- where: src/engine/time/transport/book.ts:226 (Book.sought)
- scenario: Sync at host and audio time 0, booking a hit for 100 ms. Let the audio clock advance to 120 without another mix sync, then seek the mix. The old booking's cancel callback fires even though the audio event has played. Calling Booker.cancel at the same point would leave that event alone because it reads the audio clock first.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: seek teardown uses the previous host sync as its playback cutoff
- confidence: sure

## A voice cued with a seek books hits from before it started
- where: src/engine/time/transport/book.ts:441 (Book.timeOfHit)
- scenario: After a sync at 0, cue a voice to start at mix time 100 with seek 80, rate 1 and a hit at voice ms 50. Sync at 50 with ahead 100 and late 100. The scan sees the hit in range and books it at host 70 by extrapolating behind the voice's start. The voice starts at 100 already past the hit and never plays it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: hit timestamps checked against the end of playback only
- confidence: likely

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/ticker.ts

<!-- done: 8 findings, files read: 4 -->
