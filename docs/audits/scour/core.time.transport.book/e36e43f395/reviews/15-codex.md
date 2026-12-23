## A played mark can be taken again after a slowdown moves it outside the booking window
- where: src/engine/time/transport/book.ts:356 (Book.marks)
- scenario: At host time 0, book a voice's end mark for host time 100 with ahead 100. Slow the mix to 0.1 at that sync boundary, moving the mark to host time 1000. At the next sync, host 120, the outside clock has already passed the original booking and the new mark is outside the window. The booker deletes the played booking because its old host time is past. At host 900 the same end mark comes back into range and take runs again without a seek.
- evidence: read
- severity: medium
- size: function
- cause: eviction uses the old predicted host time as proof the mix reached the mark
- confidence: sure

## Played marks removed before their predicted host time stay in the booker forever
- where: src/engine/time/transport/book.ts:357 (Book.marks)
- scenario: Book a pending cue's start mark for host time 100, let the outside clock advance beyond the booking while the host is still at 50, and drop the cue before it starts. The mark list omits canceled starts. The booker sets the stored host time to Infinity and every subsequent sync leaves the entry there even after the voice is gone, so repeating this pattern on a long-lived booker grows the map indefinitely.
- evidence: read
- severity: medium
- size: function
- cause: the played-mark sentinel has no retirement condition
- confidence: sure

## A ticker can sleep indefinitely when a mix removes itself from its next callback
- where: src/engine/time/transport/ticker.ts:181 (frame)
- scenario: Add two Ticked objects, with the first object's next callback invoking its own remove and returning Infinity. The loop splices the live array at its current index, skips the second object as it shifts down, and settles at Infinity even if the second object needs a sync on every frame. It also stores a due entry for the removed object after remove deleted that entry. A next callback that closes the ticker likewise puts its object back into the cleared due map.
- evidence: read
- severity: medium
- size: function
- cause: traversal and due writes use registrations invalidated by next
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 3 findings, files read: 3 -->
