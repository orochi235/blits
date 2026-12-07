## A take that cancels its own booker leaves its new booking scheduled
- where: src/engine/time/transport/book.ts:132 (Book.sync)
- scenario: A take schedules a future sound, calls the booker's cancel method, and returns the sound's cancellation handle. Cancel clears the booking while its handle is still undefined. The handle arrives afterward and is never called, so the sound plays after teardown.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cancellation handle arrives after teardown
- confidence: sure

## A throwing cancellation callback leaves the booker partly torn down
- where: src/engine/time/transport/book.ts:145 (Book.cancel)
- scenario: Two sounds are booked ahead, and canceling the first throws. The second sound stays scheduled and the booker stays registered with the host. Calling cancel again immediately returns because canceled was set before either callback.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: callback exception interrupts teardown
- confidence: sure

## A throwing retraction leaves stale items in the next sync's batch
- where: src/engine/time/transport/book.ts:204 (Book.marks)
- scenario: An earlier mark has already been appended to due while scanning, then canceling a later mark that moved throws once. Sync exits before clearing due. On the next sync the same earlier mark is queued again and both copies can be taken.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unguarded cancellation interrupts batch assembly
- confidence: sure

## A rate change can let a stale booking play at its old deadline
- where: src/engine/time/transport/book.ts:242 (Book.hits)
- scenario: Sync at 0 books a hit at 20 with ahead 25. Set the voice rate to 0.5 at 0 and sync next at 20, when the hit should still be 20 ms away. The old deadline equals now, so the booker skips checking the changed time and deletes the booking. The stale sound can play and the corrected hit never gets booked. Marks similarly skip retiming when their old deadline is due at line 203.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: old deadline treated as proof the item occurred
- confidence: sure

## Hits in a fractional final pass are skipped
- where: src/engine/time/transport/book.ts:260 (Book.hits)
- scenario: Cue a 400 ms patch with loop 1.5 and a hit at 100 ms. The voice plays that hit's position at both 100 and 500 ms, but the pass loop stops before index 1 because its upper bound is 0.5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: pass bound truncates the fractional final pass
- confidence: sure

## A hit crossed before a ramp reverses can be missed
- where: src/engine/time/transport/book.ts:251 (Book.hits)
- scenario: Ramp a live voice from rate 1 to -1 over 100 ms and book 100 ms ahead. Its elapsed time peaks 25 ms above the starting position and crosses a hit 20 ms ahead before reversing. The window's right endpoint initially reads the starting position and then falls below it on later syncs, so the scan never includes the hit.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: horizon endpoint used as the maximum elapsed time
- confidence: sure

## A stalled frame loses eligible late hits from a voice that ended
- where: src/engine/time/transport/book.ts:225 (Book.hits)
- scenario: A 200 ms voice has a hit at 150 ms. Sync at 0 with ahead 50 and late 150, then stall until 210. Transport advances and finishes the voice before running the booker, which scans only current voices and excludes done voices. The hit is 60 ms late and within tolerance, but is never taken.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: design
- cause: catch-up scans only voices still playing
- confidence: sure

## A rate change without history rewrites the timestamps of earlier marks
- where: src/engine/time/transport/pace.ts:154 (Pace.change)
- scenario: Start a still-live voice at host 0 on a mix without history, sync at 100, and set the mix rate to 2. Querying marks for host 0 through 49 now misses the voice's start, while a query around 50 lists it there. The old clock has been replaced, so timeOf extrapolates the new clock backward from 100.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: old clock discarded before historical timestamp lookup
- confidence: sure

## Stopping a ticker with an injected request and no cancellation still runs the queued frame
- where: src/engine/time/transport/ticker.ts:128 (ticker)
- scenario: In Node, pass a queue-backed raf without caf, add an active ticked object, and stop before dispatching the queued callback. Stop clears pending but cannot remove the callback, and frame still syncs the object and runs after callbacks. Waking before that dispatch can start two independent frame chains.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stale request callbacks remain valid after stop
- confidence: sure

## An old ticker removal handle removes a later registration
- where: src/engine/time/transport/ticker.ts:176 (ticker.add)
- scenario: Add a mix and call its removal handle, then re-add it. Calling the old handle again removes the new wake listener and stops syncing the newly registered mix.
- evidence: read
- severity: low
- fix:
- size: function
- cause: removal looks up the current subscription by mix
- confidence: sure

## Repeating an after-unsubscribe removes another subscription
- where: src/engine/time/transport/ticker.ts:186 (ticker.after)
- scenario: Register the same render callback twice and call the first unsubscribe twice. The second call finds and removes the other registration, so the render callback stops completely.
- evidence: read
- severity: low
- fix:
- size: function
- cause: unsubscribe identifies the callback instead of the registration
- confidence: sure

## The timer ticker reads an injected clock twice for each frame
- where: src/engine/time/transport/ticker.ts:125 (ticker)
- scenario: Provide a custom now that advances a scripted clock on each read for a worker's timer ticker. The timeout reads it for the stamp, then frame discards that stamp and reads it again. The first sample is lost and the mix advances to the second timestamp.
- evidence: read
- severity: low
- fix:
- size: line
- cause: timer timestamp replaced by a second clock read
- confidence: sure

## Cueing partway into a voice books hits it started past
- where: src/engine/time/transport/book.ts:229 (Book.hits)
- scenario: At host 100, cue a voice to start at 100 with seek 50 and a hit at voice time 25. With late 50, the clock inverse puts the hit at host 75 and it is taken as 25 ms late on a sync at 100. The voice only starts at host 100, already past that hit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: new track scans the clock before the voice's actual start
- confidence: sure

## Seeking from a take leaves the old batch active
- where: src/engine/time/transport/book.ts:132 (Book.sync)
- scenario: With history and a tape, book two future items and have the first take seek the mix before returning its cancellation handle. Sought clears the maps before that handle arrives, then the current sync continues taking the second item from the old timeline. The first item can remain scheduled and the second can be added to a detached hit track.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek does not invalidate in-flight and queued takes
- confidence: sure

## A held interval reads as advancing and then jumping back
- where: src/engine/time/transport/pace.ts:162 (Pace.hold)
- scenario: A tape-backed rebase holds mix time 100 over host times 100 through 100 + HELD with rate 1 on both sides. A historical reading midway uses the old running clock and returns 100 + HELD / 2, then falls back to 100 at the resume anchor. It should read 100 across the hold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: resume logged without a stopped segment for the hold
- confidence: sure

## Files read

src/engine/time/transport/book.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts
<!-- done: 15 findings, files read: 3 -->
