## A take can move another item at the current timestamp and the booker still hands it over at the old time
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: With ahead: 0, sync to 20 ms with two live voices whose first hits are both at 20. The first hit's take seeks the second voice back to 0. The second hit now falls at 40, outside this sync's window, but the batch skips revalidation because its old time equals now and takes it immediately. It should wait for the voice to reach the hit again.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: revalidation excludes items at the sync boundary
- confidence: sure

## A retraction callback can remove the first item of the next take batch and it is still handed over
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: With ahead: 60, sync at 0 to book one voice's hit at 50, with a second voice's custom mark at 100 still outside the window. Slow the first voice to rate 0.25 and sync at 50 with the outside clock still at 40. The mark is collected before the hit is retracted. If the hit's cancel callback fades the second voice out immediately, the mark is gone, but the first take skips revalidation and hands it over at 100 anyway.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: batch revalidation only accounts for mutations from earlier takes
- confidence: sure

## A booker's first sync drops hits the voice crossed before turning within the late window
- where: src/engine/time/transport/book.ts:605 (Book.scan)
- scenario: Start a long voice at rate 1 and ramp it to -1 over 200 ms, with a hit at voice time 49. Register a booker with ahead: 20 and late: 100 before jumping from host 0 to host 120 for its first sync. The hit crossed forward at about 86 ms and the voice peaked at 50 at host 100. The first sync uses 120 as prev, so latePeak ignores the peak and the scan sees a maximum of 48 over the upcoming window. It drops the hit even though the forward crossing is only about 34 ms late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: the first peak scan starts at the current frame instead of the beginning of the late window
- confidence: sure

## The next sync repeats a hit already retimed after a seek in its take batch
- where: src/engine/time/transport/book.ts:577 (Book.scan)
- scenario: With ahead: 100 and late: 40, sync at 0 with two live voices whose hits fall at 50 and 60. While taking the first hit, seek the second voice from 0 to 10. The batch revalidates its hit and schedules it at 50. At sync 60 with the outside clock also at 60, the second voice's track still sees the seek as new. It deletes the played booking even though it was made after the seek, then takes the same crossing at 50 again as 10 ms late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: track-wide seek invalidation also deletes bookings validated after that seek
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts

<!-- done: 4 findings, files read: 2 -->
