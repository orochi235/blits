## A retraction callback can cancel its booker and still receive new takes
- where: src/engine/time/transport/book.ts:123 (Book.sync), src/engine/time/transport/book.ts:230 (Book.marks)
- scenario: Book an upcoming mark and change the rate so it moves within the window. Let its returned cancel callback call booker.cancel() on its first invocation. The booking is still in the map so teardown invokes that callback a second time. The scan then queues a replacement and the batch captures the post-cancel epoch, so take runs on the canceled booker and its replacement booking cannot subsequently be canceled through that handle.
- evidence: read
- severity: medium
- size: function
- cause: callbacks run before removing bookings and before capturing the batch epoch
- confidence: sure

## A take that cancels its own booker can retract an item already handed over to play now
- where: src/engine/time/transport/book.ts:140 (Book.sync)
- scenario: After syncing both clocks at 0, sync host time 100 while the outside clock reads 140, with a newly visible hit at host time 120. The estimate is 102 and the predicted 122 is already past outside, so take receives 140 and played is true. If take cancels its booker and returns a cancellation handle, the epoch check invokes that handle anyway because 120 is ahead of host time 100. The booker should cancel only items still ahead, as it does when cancellation happens after take returns.
- evidence: read
- severity: low
- size: line
- cause: interrupted take ignores the booking's played flag
- confidence: sure

## An externally played booking can be canceled and taken a second time
- where: src/engine/time/transport/book.ts:228 (Book.marks), src/engine/time/transport/book.ts:306 (Book.scan)
- scenario: Book a hit at host and outside time 30 from a sync at 0. Slow the voice so the hit moves to host time 60, then sync at host time 16 with the outside clock at 36. The original hit already played at 30 outside, yet Book retracts it and takes it again because its old host timestamp is still ahead of 16. Moving a hit that already played should leave the original take alone.
- evidence: read
- severity: medium
- size: function
- cause: pending status inferred from the old host timestamp despite the outside clock passing the booking
- confidence: sure

## A new booker misses eligible hits from voices that retire on its first sync
- where: src/engine/time/transport/book.ts:259 (Book.hits)
- scenario: Sync a 200 ms voice at 0, add a booker with late 100, then sync at 210. A hit at 150 is only 60 ms late, but the voice is now retired and the booker has no track from a previous sync, so the hit is never handed over. The same hit would be handed over if the voice survived that frame.
- evidence: read
- severity: medium
- size: line
- cause: retired scans require a preexisting track
- confidence: sure

## A stalled frame can miss a hit crossed before a voice turned back
- where: src/engine/time/transport/book.ts:316 (Book.scan)
- scenario: Start a voice at rate 1 and ramp to -1 over 100 ms from mix time 0. With ahead 10 and late 100, sync at 0 and then at 100. The voice crosses a hit at elapsed 20 around host time 28, peaks at elapsed 25, then returns to 0. The hit should be taken about 72 ms late. The first scan cannot see it and the second scan searches for peaks only from mix time 100 on.
- evidence: read
- severity: medium
- size: function
- cause: peak search ignores the interval since the previous sync
- confidence: sure

## A seek can make a tag-filtered booker take hits from an excluded voice
- where: src/engine/time/transport/book.ts:178 (Book.sought), src/engine/time/transport/book.ts:258 (Book.hits)
- scenario: Book only tag drums. With history, seek a live, untagged 200 ms voice back to elapsed 100, then let the next sync land just past its end. With late 100, an untagged hit at elapsed 150 can be taken because sought seeded a track without applying the tag filter and the retired scan uses that track directly.
- evidence: read
- severity: medium
- size: line
- cause: seek initializes tracks without applying the booker's filter
- confidence: sure

## Syncing from inside a take callback discards the remaining hits in that batch
- where: src/engine/time/transport/book.ts:115 (Book.sync)
- scenario: Two hits at 50 and 60 are queued at host time 0. The take callback for the first hit calls mix.sync(0) once. The inner booking pass empties the shared due array and finds no new hits because the outer scan already advanced seenTo to the end of the window. The outer pass resumes with an empty batch and the hit at 60 never reaches take.
- evidence: read
- severity: medium
- size: design
- cause: nested sync shares a mutable queue and committed scan cursor
- confidence: sure

## A reversing transport reports the wrong host timestamp for its mix time
- where: src/engine/time/transport/pace.ts:100 (Pace.timeOf)
- scenario: Create a standalone transport with no mixes or history, set rate to -1 before its first sync at host time 100, and sync at 120. The clock now reads 80 and will read 70 at host time 130, but when(70) returns 100, at which time the clock reads 100. This is a supported reverse rate on a standalone transport.
- evidence: read
- severity: medium
- size: function
- cause: inverse lookup uses the forward-clock solver for a negative rate
- confidence: sure

## Removing a mix during a frame can still sync it after removal
- where: src/engine/time/transport/ticker.ts:166 (ticker.frame)
- scenario: Add mixes A and B in that order. In A's sync, call B's remove and tear down B's frame resources. The ticker still invokes B.sync from its earlier snapshot in the same frame, after the registration and resources are gone.
- evidence: read
- severity: low
- size: function
- cause: frame snapshot is invoked without checking the registration is still active
- confidence: sure

## Starting a voice partway in can book hits it skipped
- where: src/engine/time/transport/book.ts:363 (Book.timeOfHit)
- scenario: Cue a voice at host and mix time 100 with seek 50 and hits at 25 and 75. With a 40 ms late window, syncing at 100 makes take receive the hit at 25 as 25 ms late. That hit never played because the voice started at elapsed 50. Only the hit at 75 should be booked.
- evidence: read
- severity: medium
- size: function
- cause: hit timestamps extrapolate the clock to before the voice starts
- confidence: sure

## Files read

src/engine/time/transport/book.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 10 findings, files read: 3 -->
