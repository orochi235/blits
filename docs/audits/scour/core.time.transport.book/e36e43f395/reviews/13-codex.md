## Hits on a backward leg can be booked before their forward crossing enters the lookahead
- where: src/engine/time/transport/book.ts:509 (Book.scan)
- scenario: Start a forward owner at 0 and give it a 400 ms child at seek 100 and rate -1. Ramp the child to +1 over 100 ms. Book with ahead 10, late 40 and a child hit at 90, then sync at 0. The child has no reading at -40 and reads 91 at host 10, so the hit passes the elapsed filter. Its next forward crossing of 90 is at about host 88.7. The scan queues that timestamp immediately, outside the 10 ms booking window.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: elapsed ceiling admits crossings beyond the host-time window
- confidence: sure

## A take can move a hit that the same batch still hands out at its old time
- where: src/engine/time/transport/book.ts:162 (Book.sync)
- scenario: Cue two voices with hits 50 and 60 ms ahead and register a booker with ahead 100. In the first hit's take, set the second voice's handle.rate to 0.5. The second hit now falls 120 ms ahead, but the due array already holds its old timestamp and the rate write does not advance the booker's epoch. The next callback books the hit at 60. A stalled frame can let the outside clock play it before the booker checks the new time.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: design
- cause: due batch survives mix writes made by take
- confidence: sure

## A wake during sync can be consumed before the requested frame
- where: src/engine/time/transport/ticker.ts:168 (ticker frame)
- scenario: An attached Ticked becomes inert in its first sync and calls ticker.wake() during that sync to request an after notification on the following frame. wake schedules the following frame, but the current frame consumes woken and records an infinite due time for the inert mix. The requested frame syncs the mix without notifying after, although wake promises a frame that syncs and notifies after.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: frame clears wake requests made after it started
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 3 findings, files read: 3 -->
