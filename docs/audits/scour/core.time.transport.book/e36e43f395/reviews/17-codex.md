## Removing an every-frame mix can draw a remaining inert mix
- where: src/engine/time/transport/ticker.ts:190 (frame)
- scenario: Register an every-frame mix first and an inert mix second. Let the registration frame finish, then remove the first mix between frames. The previous frame skipped calculating the inert mix's due, so the already scheduled next frame treats that missing entry as due. This calls after even though the only remaining mix is inert and nothing woke.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: early exit leaves per-mix draw boundaries uninitialized
- confidence: sure

## Played marks that move out of range survive voice teardown
- where: src/engine/time/transport/book.ts:357 (Book.marks)
- scenario: Book a custom mark on a voice and let the outside clock pass its scheduled time before the mix host reaches it. Set the voice's rate to zero before it reaches the mark and sync. The mark disappears from the list and the played booking's host time becomes Infinity. Drop the voice while it is still stopped. Later syncs cannot delete the booking because Infinity never becomes past, so repeating this sequence retains one booking and its take handle per dropped voice until booker cancellation or a mix seek.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: played mark tombstone lacks voice lifetime check
- confidence: sure

## Removing a mix from its next callback can put the remaining mixes to sleep
- where: src/engine/time/transport/ticker.ts:181 (frame)
- scenario: Register two Ticked objects. In the first object's next callback, invoke the removal function returned by add and return Infinity. Removing it splices the array under the loop, so the second object shifts into the index just visited. The ticker skips that object's next callback and goes idle even if it needs every frame. It also writes a dues entry for the removed object after removal already cleared that entry.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/ticker.ts
- size: function
- cause: invokes user callbacks while iterating the mutable mix list
- confidence: sure

## Retaking a late mark uses its obsolete host timestamp
- where: src/engine/time/transport/book.ts:343 (Book.marks)
- scenario: Book a voice mark for host time 100, then move it to 100.5 with a small voice rate change. Sync at 120 with the outside clock still short of the original booking and its mapping shifted by more than 50 ms. With a late window of 20 ms, the mark is listed and the booker retakes it, but presents timestamp 100 and lateBy 20 instead of 100.5 and 19.5. The hit path updates the stored timestamp before the equivalent retake.
- evidence: read
- severity: low
- fix: src/engine/time/transport/book.ts
- size: line
- cause: mark retake keeps the previous timestamp
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 4 findings, files read: 3 -->
