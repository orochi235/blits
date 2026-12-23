## Played voice marks can stay in a booker's map after their voices are gone
- where: src/engine/time/transport/book.ts:357 (Book.marks)
- scenario: An ahead-booked voice mark plays on an outside clock that jumps ahead. Before the mix reaches the mark, drop the voice or cut it short so the mark disappears from the list. The booker replaces the booking's host time with Infinity and therefore never deletes it on later scans. Repeated cancellations of scheduled voices can accumulate obsolete bookings for the lifetime of the booker, including their take handles.
- evidence: read
- severity: medium
- size: function
- cause: played mark sentinel has no voice lifetime check
- confidence: sure

## Mark retakes use the old host time after a small move
- where: src/engine/time/transport/book.ts:338 (Book.marks)
- scenario: An ahead-booked mark moves from host time 100 to 100.5 after a small rate adjustment. At host time 120, the outside clock has been suspended at 0 and the booking is still queued. The within-1-ms branch recognizes that the mark was reached but retakes it with timestamp 100 and lateness 20. It should use 100.5 and 19.5, as the hit path does. With a late window of 19.75 ms the same discrepancy prevents a retake altogether.
- evidence: read
- severity: low
- size: line
- cause: missing host time update before retake
- confidence: sure

## A custom mix's next callback can undo registration cleanup or put other mixes to sleep
- where: src/engine/time/transport/ticker.ts:187 (ticker frame)
- scenario: A custom Ticked calls close() from next(). Close clears the collections, but the running frame puts the mix back into dues and subsequent close calls leave it there. If the first of two registrations instead removes itself from next() and returns Infinity, splicing the live array skips the second registration. The ticker can then sleep indefinitely even though the second mix needs another frame.
- evidence: read
- severity: low
- size: function
- cause: live registration iteration across a callback that can remove registrations
- confidence: sure

## A host-clock reset can move a booking in the wrong direction on the outside clock
- where: src/engine/time/transport/book.ts:144 (Book.sync)
- scenario: Sync at host time 100 and outside time 1000, booking a hit 100 ms ahead for outside time 1100. Sixteen ms later, the host clock reports 90 after a restart while the independent outside clock reads 1016. The transport rebases and leaves the hit 100 ms away. The booker predicts 990 from the negative host delta, treats the 26 ms residual as jitter, and reschedules the hit for 1091.3. It should use the new host-to-outside mapping and schedule it for 1116.
- evidence: read
- severity: medium
- size: function
- cause: clock smoothing spans a host timestamp discontinuity
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 4 findings, files read: 3 -->
