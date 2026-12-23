## A take can retime a voice and the same batch still schedules its hit at the old time
- where: src/engine/time/transport/book.ts:162 (Book.sync)
- scenario: At host 0, book an announced mark at 10 and a voice hit at 20 with ahead 30. In the mark's take, halve the running voice's rate. The hit now falls at 40, outside the lookahead window. Both items were collected before take ran and the rate write leaves the booker's epoch alone, so the hit is still handed to the outside scheduler at 20. If the next sync is at 25, within the configured lookahead, the outside clock can already have played the obsolete booking.
- evidence: read
- severity: medium
- size: function
- cause: precomputed batch survives voice mutations
- confidence: sure

## Cancel leaves an on-time booking queued when the outside clock is exactly at its time
- where: src/engine/time/transport/book.ts:166 (Book.sync)
- scenario: With ahead 0, sync on an announced mark at host 100 while the outside clock and its estimate both read 100. A take queues the mark at 100 and returns its cancel function. Cancel the booker before the outside clock advances. The new booking has already been marked played by the equality comparison, so cancel never calls the returned function. The booking rule says equality is still about to play, which the strict comparison in playedBy also implements.
- evidence: read
- severity: medium
- size: line
- cause: inconsistent outside clock equality
- confidence: sure

## A mix added during sync can miss its first draw
- where: src/engine/time/transport/ticker.ts:169 (ticker frame)
- scenario: In a one-shot Ticked.sync callback, add a second Ticked that is inert because its output is static but needs its first sync to initialize that output. The first Ticked also reports inert after its one shot. The sync loop has already snapshotted registrations, so the addition first syncs in the next frame. The current frame consumes the add's wake and caches Infinity for both. On the next frame no due boundary or wake calls after, so the static result never draws.
- evidence: read
- severity: medium
- size: function
- cause: a wake for the next frame is consumed by the current frame
- confidence: sure

## A throwing frame cancel callback leaves a closed ticker attempt running
- where: src/engine/time/transport/ticker.ts:200 (ticker stop)
- scenario: A custom raf/caf adapter throws from caf while a callback is pending, for example when its backing scheduler has already been disposed. Calling close exits from stop before invalidating the pending frame or releasing the wake subscriptions. If the queued frame runs, it still syncs the mixes and can schedule another. Even if the adapter discarded that frame, the ticker retains its registrations and callbacks.
- evidence: read
- severity: low
- size: function
- cause: frame cancellation precedes internal teardown
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 4 findings, files read: 3 -->
