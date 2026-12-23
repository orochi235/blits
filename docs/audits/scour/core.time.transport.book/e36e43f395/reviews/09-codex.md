## A short cue's hits disappear when it finishes before its first booking sync
- where: src/engine/time/transport/book.ts:317 (Book.hits)
- scenario: Keep the mix moving with another voice. With a booker active and a 100 ms late window, cue a 20 ms voice with a hit at 10 ms from the current mix time, then sync 40 ms later. The finished voice is available in the retired list, but the booker has no track yet and skips it. The hit should be taken 30 ms late.
- evidence: read
- severity: medium
- size: line
- cause: retired scan requires a previously created track
- confidence: sure

## Cancel can leave a booking still ahead on the outside clock
- where: src/engine/time/transport/book.ts:209 (Book.cancel)
- scenario: Book a hit at host time 100 ms while the outside clock is aligned, then suspend the outside clock at 80 ms and sync at host time 105 ms. The hit has yet to play. The sync drops its booking at line 159 based on host time, so cancel cannot retract it before the outside clock resumes. Cancel promises to retract every booking still ahead.
- evidence: read
- severity: medium
- size: function
- cause: booking retention and teardown use host time as a playback test
- confidence: sure

## The ticker's after contract omits its grid and inert draw suppression
- where: src/engine/time/transport/ticker.ts:160 (frame)
- scenario: Add a mix on a 100 ms grid, acquire a hold and use after to run work after every sync as its API describes. Syncs at 16 and 33 ms run without calling after. ticker-grid.test.ts explicitly expects suppression, so callers need the public contract to describe which frames invoke after.
- evidence: read
- severity: medium
- fix: src/types/ticker.ts
- size: line
- cause: public callback contract describes every sync frame
- confidence: sure

## Booking lookahead misses a backward child's peak when its owner turns forward
- where: src/engine/time/transport/book-items.ts:57 (peak)
- scenario: Give a backward-running child a hit it is approaching while its owner runs backward, so the two directions make the child advance in mix time. Ramp the owner from -1 to +1. A lookahead spanning the whole ramp can have both endpoints below the hit while the child crosses it on the way up at the middle. The owner's negative-to-positive zero crossing is excluded from furthest, so the booker misses the hit inside its lookahead.
- evidence: read
- severity: medium
- size: function
- cause: extrema search assumes an owner's local minimum cannot be a descendant's maximum
- confidence: sure

## A failed ticker registration leaves an unsynced mix deciding when to wake
- where: src/engine/time/transport/ticker.ts:204 (add)
- scenario: A Ticked adapter throws from onWake when its source is disconnected. If an already running ticker catches the failed add and continues, the adapter remains in mixes but never enters unwakes. Its sync never runs, yet the ticker still reads its inert and next, and an adapter with inert false and no next keeps the ticker awake after the real mixes go idle. The failed add also leaves no remove to release the adapter.
- evidence: read
- severity: low
- size: line
- cause: registration publishes the mix before subscribing
- confidence: sure

## A wake from after can leave two sleep timers for the same boundary
- where: src/engine/time/transport/ticker.ts:188 (frame)
- scenario: With a mix on a 100 ms grid, call ticker.wake once from the after callback at time 0 to request another sync. This queues a frame, then the original frame also schedules the sleep timer for 80 ms. The queued frame at 16 ms observes the wake and schedules another timer for the same boundary, overwriting the first timer handle. Closing the ticker before 80 ms clears only the second timer. The first timer still fires, and its callback can schedule a frame that executes after close.
- evidence: read
- severity: medium
- size: line
- cause: sleep can be armed with a wake frame already pending
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/ticker.ts

<!-- done: 6 findings, files read: 4 -->
