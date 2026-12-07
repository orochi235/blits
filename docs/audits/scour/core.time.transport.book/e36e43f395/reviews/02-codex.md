## A take that cancels its own booker leaves its future booking active
- where: src/engine/time/transport/book.ts:132 (Book.sync)
- scenario: A take schedules a future event, calls its booker's cancel, then returns the handle → cancel finds the booking with no handle, clears it, and the handle returned afterward is never canceled.
- evidence: read
- severity: medium
- size: function
- cause: cancellation can run before the handle is assigned
- confidence: sure

## A throwing cancellation leaves the booker attached
- where: src/engine/time/transport/book.ts:145 (Book.cancel)
- scenario: A caller's cancellation callback throws for the first of two future bookings → the second booking stays active and the booker remains attached, while subsequent cancel calls return immediately.
- evidence: read
- severity: medium
- size: function
- cause: teardown calls user callbacks before cleanup without isolating failures
- confidence: sure

## A throwing retime cancellation can repeat takes from an aborted scan
- where: src/engine/time/transport/book.ts:245 (Book.hits)
- scenario: A sync queues a new announcement, then a hit's retime cancellation throws → the queued announcement survives in the shared due array. The next sync lists and queues it again, then takes both copies if the cancellation succeeds on retry.
- evidence: read
- severity: medium
- size: function
- cause: a user callback can abort a scan with a partially populated due array
- confidence: sure

## An overdue booking keeps its old timestamp even when the event is still ahead
- where: src/engine/time/transport/book.ts:242 (Book.hits)
- scenario: Book a hit at host 200 on the sync at 112, slow its voice to half speed at 112, and next sync at 204 → the hit now belongs at 288, but the scan treats the old host timestamp as settled and removes its record without rebooking. Marks have the analogous early exit in Book.marks at line 203.
- evidence: read
- severity: medium
- size: design
- cause: old host timestamp is used to establish that a moved item has already happened
- confidence: sure

## A short voice can finish before its first in-window hit is taken late
- where: src/engine/time/transport/book.ts:225 (Book.hits)
- scenario: With ahead 10 and late 40, sync a 30 ms voice at age 0 and again at age 40. Its hit at age 20 is outside the first lookahead and only 20 ms late at the second sync, but the voice is already retired when booking runs and the hit is lost.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts, src/engine/time/transport/transport.ts, src/engine/mix/move.ts
- size: design
- cause: booking reads only surviving voices after advancing the mix
- confidence: sure

## A ramp that turns backward can hide forward hits near its peak
- where: src/engine/time/transport/book.ts:251 (Book.hits)
- scenario: An endless voice ramps from rate 1 to -1 over 100 ms at elapsed 0. With a 100 ms lookahead and syncs at host 0 and 100, both lookahead endpoints read 0 or less, so a hit at elapsed 20 is never taken even though the forward crossing occurs near host 28.
- evidence: read
- severity: medium
- size: design
- cause: scan treats the elapsed reading at the horizon as the maximum of the window
- confidence: sure

## Infinite lookahead hangs when a voice loops forever
- where: src/engine/time/transport/book.ts:261 (Book.hits)
- scenario: Book with ahead Infinity on an unpaced mix containing a looping 400 ms patch with a hit, then sync at 0 → the horizon and last pass are both Infinity and the booking scan never returns.
- evidence: read
- severity: low
- fix: src/engine/time/transport/book.ts, src/types/place.ts
- size: function
- cause: an unbounded scheduling window feeds an unbounded pass loop
- confidence: sure

## Seeking from a take lets the current sync submit stale bookings
- where: src/engine/time/transport/book.ts:125 (Book.sync)
- scenario: On a history-enabled mix, the first take seeks the mix while two later hits are still in the due array → sought clears the old tracks, but the outer sync keeps submitting entries from the old timeline and stores their handles in detached maps.
- evidence: read
- severity: medium
- size: function
- cause: seek invalidates booking maps without invalidating the active batch
- confidence: sure

## A host clock restart can suppress every mark after a seek
- where: src/engine/time/transport/book.ts:198 (Book.marks)
- scenario: Seek when host timestamp is 10000, then restart the host clock at 0. The transport rebases and continues playing, but a new mark at host timestamp 100 is silently ignored because the seek floor is still 10000.
- evidence: read
- severity: low
- size: function
- cause: the seek floor survives a change in host timestamp origin
- confidence: sure

## The clock advances during a recorded hold when read back
- where: src/engine/time/transport/pace.ts:170 (Pace.hold)
- scenario: On a history mix running at rate 1, rebase after host-relative time 100. The tape inserts a held step ending at 100 plus HELD, but a read midway through the step uses the old advancing clock. A read at the end then returns 100, so the history briefly runs backward and the inverse can report a crossing during a hold.
- evidence: read
- severity: low
- size: design
- cause: only the resumed clock is logged
- confidence: sure

## A stale animation callback runs after stop and can start a second loop
- where: src/engine/time/transport/ticker.ts:142 (frame)
- scenario: Supply the documented custom raf without a matching caf, then call add, stop, and wake before delivering queued frames → the first callback still syncs, clears the pending ID of the replacement, and can enqueue a second chain of frames.
- evidence: read
- severity: medium
- size: function
- cause: frame callbacks do not verify that their request is still current
- confidence: sure

## Repeating an after unsubscribe can remove another registration
- where: src/engine/time/transport/ticker.ts:187 (Ticker.after)
- scenario: Register the same callback twice, then call the first unsubscribe twice → both entries are removed even though the second subscription's unsubscribe was never called.
- evidence: read
- severity: low
- size: function
- cause: unsubscribe looks up a callback by identity instead of tracking its registration
- confidence: sure

## An old remove handle can detach a later attachment of the same mix
- where: src/engine/time/transport/ticker.ts:177 (Ticker.add)
- scenario: Add a mix, remove it, add it again, then invoke the first remove handle again during teardown → the later attachment and its wake listener are removed.
- evidence: read
- severity: low
- size: function
- cause: remove looks up the current attachment by mix identity
- confidence: sure

## A valid hit on an infinite-duration patch is never taken
- where: src/engine/time/transport/book.ts:263 (Book.hits)
- scenario: Cue a patch with duration Infinity and a hit at voice time 50. Validation accepts the hit, but computing pass zero's elapsed time multiplies zero by Infinity, yielding NaN. The hit is skipped at every sync. Book.timeOfHit repeats the same calculation.
- evidence: read
- severity: low
- size: function
- cause: the first pass's origin is computed by multiplying by infinite duration
- confidence: sure

## A capped ticker stalls after its clock moves backward
- where: src/engine/time/transport/ticker.ts:148 (frame)
- scenario: Run a 60 fps ticker with a custom now function, then reset that clock from 10000 to 0. Each animation frame is skipped until the new clock reaches the old grid, and timer mode instead asks for a delay measured against that grid. The mix receives no sync to perform its supported clock rebase.
- evidence: read
- severity: medium
- size: function
- cause: the throttle treats a clock reset as a frame arriving early
- confidence: sure

## Files read

src/engine/time/transport/book.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 15 findings, files read: 3 -->
