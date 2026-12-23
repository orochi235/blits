## Played marks can outlive every reference to their voice in a booker
- where: src/engine/time/transport/book.ts:357 (Book.marks)
- scenario: Book a mark ahead, let the outside clock advance past it while the host has yet to reach it, then cut the voice short so the mark disappears. The first sync without the mark stores Infinity in its booking. Every later sync keeps that entry, even after the voice is collected. Repeating this sequence grows the booker's map until seek or cancel.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: no expiry for played marks moved outside the window
- confidence: sure

## A retaken mark keeps its old timestamp after a small move
- where: src/engine/time/transport/book.ts:337 (Book.marks)
- scenario: Book a voice mark at host time 100, then adjust the voice's rate so the mark moves to 100.5. Let the outside clock stay suspended at 0 and next sync at host time 105 with a late window of 20. The clock jump triggers a retake, but the mark still reports timestamp 100 and lateBy 5. The current mark is listed at 100.5 and is 4.5 ms late. The corresponding hit branch copies the current time before calling retake.
- evidence: read
- severity: low
- fix: src/engine/time/transport/book.ts
- size: line
- cause: stale booking time passed to retake
- confidence: sure

## A ticker can fall asleep when a next callback removes itself
- where: src/engine/time/transport/ticker.ts:181 (frame)
- scenario: Add two Ticked objects. The first object's next calls its own remove and returns Infinity. The second object's next would return the current timestamp because it needs each frame. Removing the first splices the array during iteration, which skips the second and lets the ticker sleep indefinitely until a wake. The frame also writes a due entry for the removed object after removal deleted it.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: mutable scheduling iteration across callbacks
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 3 findings, files read: 3 -->
