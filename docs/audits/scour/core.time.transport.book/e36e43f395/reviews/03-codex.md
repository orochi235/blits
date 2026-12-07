## Fractional loops lose hits in their final partial pass
- where: src/engine/time/transport/book.ts:260 (Book.hits)
- scenario: Cue a 100 ms patch with loop 1.5 and a hit at 25 ms → the hit fires at 25 ms but is never booked at 125 ms, even though the voice runs to 150 ms. The last-pass index is capped at 0.5, so integer pass 1 is skipped entirely.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: raw pass count used as an integer scan bound
- confidence: sure

## Bookings that become due between syncs bypass retiming
- where: src/engine/time/transport/book.ts:242 (Book.hits), src/engine/time/transport/book.ts:203 (Book.marks)
- scenario: With a 100 ms lookahead, book a voice hit for host time 110 at sync 100, then immediately slow its voice to half speed. At host 116 the outside clock has only reached 105, so the old booking is still pending. The booker treats it as final even though the hit moved to 120, and the stale outside work plays with no cancellation or replacement. The same old-time check exempts moved voice marks from retiming.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: expiry uses the old booking timestamp before checking the current item time
- confidence: sure

## A take that cancels its booker leaves its own future booking live
- where: src/engine/time/transport/book.ts:132 (Book.sync)
- scenario: Inside take for a mark 50 ms ahead, schedule outside work, call booker.cancel(), and return the work's cancellation handle → cancel sees a booking with no handle and clears it. The returned handle is never canceled, so that mark still plays after teardown.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: cancellation handle arrives after the booker clears the booking
- confidence: sure

## One throwing cancellation callback prevents teardown and leaves later bookings live
- where: src/engine/time/transport/book.ts:145 (Book.cancel)
- scenario: Book two future hits and have the first cancellation callback throw, as an outside scheduler can when its context has been closed → cancel exits before calling the second handle or unhooking the booker. Calling cancel again returns immediately because canceled is already set.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unguarded external callbacks run before teardown completes
- confidence: sure

## An interrupted booking scan can deliver its queued items twice
- where: src/engine/time/transport/book.ts:120 (Book.sync), src/engine/time/transport/book.ts:204 (Book.marks)
- scenario: Book mark B for host 150 at sync 100, then announce mark A for host 130. At sync 110, an outside-clock jump triggers retiming and B's cancellation callback throws once. A was already queued. Sync again at 120 and A is queued a second time, so both copies reach take and the second handle overwrites the first.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a cancellation exception aborts the scan with its shared due queue still populated
- confidence: sure

## A stalled frame loses otherwise eligible late hits on voices that finish during the gap
- where: src/engine/time/transport/book.ts:223 (Book.hits)
- scenario: Cue a 100 ms voice with a hit at 95, use ahead 20 and late 40, and sync at 70 and 110 → the hit was outside the first lookahead and only 15 ms late at the second sync. The transport has already finished the voice before the booker scans, so no take occurs.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/mix/hosts.ts
- size: design
- cause: hit enumeration only sees voices still active after the frame advances
- confidence: sure

## A voice that turns around inside the lookahead can lose hits on its forward leg
- where: src/engine/time/transport/book.ts:251 (Book.hits)
- scenario: At host 100 ramp a still-live voice from rate 1 to -1 over 100 ms and start a booker with ahead 100. A hit 20 voice ms ahead is reached on the forward leg about 28 host ms later. The lookahead endpoint reads the same voice time as the start, then falls on subsequent syncs, so the hit is never scanned even while the voice advances toward and passes it.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: lookahead endpoint is treated as the maximum reading over the interval
- confidence: sure

## A seek's mark cutoff survives a host clock reset at its old timestamp
- where: src/engine/time/transport/book.ts:198 (Book.marks)
- scenario: Seek a taped mix after syncing at host 1000, then reset its host clock and sync at 0. Announce a new mark for host 50 and sync at 16 with ahead 100 → the mark is listed but rejected because 50 is below the old seek cutoff. Fresh marks continue to be suppressed until the new host clock catches up.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek cutoff is stored in raw host timestamps across changes of origin
- confidence: sure

## A seek inside take leaves the pre-seek queue running
- where: src/engine/time/transport/book.ts:122 (Book.sync), src/engine/time/transport/book.ts:157 (Book.sought)
- scenario: Let two future marks queue at one sync and seek past both from the first take on a taped mix → sought clears the booking maps but the current take's handle and the next queued mark survive. The remaining take still receives its pre-seek time even though the seek invalidated that schedule.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek invalidates the maps without invalidating the in-flight batch
- confidence: sure

## Retiming can replay a hit already handed off at the outside clock's now
- where: src/engine/time/transport/book.ts:128 (Book.sync), src/engine/time/transport/book.ts:183 (Book.stands)
- scenario: Sync at host and outside time 0, then at host 100 with outside time 140 and first book a hit for host 120. Smoothing predicts outside 122 but take receives 140, so it can play immediately. At host 110 with outside time 150, the prediction moves to 123.9, triggering a cancel and a second immediate take at 150 even though the first has already played.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: booking records retain the unclamped prediction and judge expiry only in host time
- confidence: sure

## Pausing a mix without history timestamps past events at the pause
- where: src/engine/time/transport/pace.ts:88 (Pace.timeOf), src/engine/time/transport/pace.ts:153 (Pace.change)
- scenario: On a mix without history, run a long voice through a hit at 20, pause at host 100, attach a booker with late 10, and sync at 105. The only remaining pace is stopped at 100, so the inverse maps mix time 20 to host 100 and delivers the 85 ms old hit as 5 ms late. The same mapping timestamps older voice marks at the pause.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: dropping the preceding clock makes the stopped inverse assign the pause timestamp to every earlier reading
- confidence: sure

## The historical clock keeps advancing inside a held interval
- where: src/engine/time/transport/pace.ts:162 (Pace.hold), src/engine/time/transport/pace.ts:66 (Pace.reading)
- scenario: A taped transport rebases while running at rate 1, holding from internal host 100 to 100 plus its held step. A historical timestamp halfway through that interval reads above 100, then the end of the interval reads 100 again. A mark pinned inside the held interval therefore reads a later mix time than the end of the hold.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the log records the resume clock but omits the zero-rate span
- confidence: sure

## The first rate change on a negative timestamp overwrites the earlier history
- where: src/engine/time/transport/pace.ts:153 (Pace.change)
- scenario: Sync a mix with history at -200 and then -100, and change its rate to 2 at -100. The default identity clock is anchored at 0, so change replaces it despite history being enabled. A historical read at host -150 then extrapolates the new rate and returns -200 instead of -150.
- evidence: read
- severity: low
- fix:
- size: function
- cause: the initial clock uses a zero anchor that doubles as its ordering key
- confidence: sure

## Expiring announcements before the scan defeats the booker's late allowance
- where: src/engine/time/transport/book.ts:194 (Book.marks)
- scenario: Without history, sync at 0, announce a mark for host 100, then sync at 80 and 110 with ahead 10 and late 30. The first sync after the announcement is too early to book it, and the second has already pruned it before marks runs, so the 10 ms late take never happens.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts, src/engine/mix/hosts.ts
- size: design
- cause: the listing used by the booker loses past announcements regardless of the late window
- confidence: sure

## Hits on a patch of unbounded duration are never booked
- where: src/engine/time/transport/book.ts:263 (Book.hits), src/engine/time/transport/book.ts:302 (Book.timeOfHit)
- scenario: Use an Infinity-duration function patch for an ongoing voice and put a hit 50 ms into it. The hit passes validation, but on pass zero the scan calculates 0 times Infinity plus 50, which is NaN. The hit is skipped rather than taken once at 50.
- evidence: read
- severity: low
- fix:
- size: function
- cause: pass offset multiplication is used even for the unbounded first pass
- confidence: sure

## Infinite lookahead on an endless loop can hang sync
- where: src/engine/time/transport/book.ts:260 (Book.hits)
- scenario: Use ahead Infinity to request all future hits and cue a 100 ms patch with loop true and a hit in each pass. With a running mix clock, the scan has no finite last pass and never returns. An unbounded request that cannot be fulfilled should fail without trapping the caller in sync.
- evidence: read
- severity: low
- fix: src/engine/mix/hosts.ts
- size: line
- cause: unvalidated lookahead can produce an infinite enumeration bound
- confidence: sure

## A stale remove can unregister a mix that was added again
- where: src/engine/time/transport/ticker.ts:176 (ticker.add)
- scenario: Save the remove returned by add(mix), invoke it, add the same mix again, then invoke the old remove during repeated cleanup. It looks up the new registration by mix and removes that registration, so the mix stops syncing and loses its wake listener.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: remover keys off mix identity without checking registration identity
- confidence: sure

## An after unsubscribe can remove a different registration of the same callback
- where: src/engine/time/transport/ticker.ts:184 (ticker.after)
- scenario: Register callback A, then B, then A again. Unsubscribe the second A → the next frame runs B then A, although the remaining registrations are the first A and then B. Invoking that same unsubscribe again removes the first registration too.
- evidence: read
- severity: low
- fix:
- size: function
- cause: callback identity is used in place of subscription identity
- confidence: sure

## A custom animation frame can still sync mixes after stop
- where: src/engine/time/transport/ticker.ts:127 (ticker), src/engine/time/transport/ticker.ts:141 (frame)
- scenario: Supply a custom raf backed by a callback queue and omit optional caf. Add a mix, stop the ticker, then let the queued callback arrive → the fallback canceller cannot remove that request and frame still syncs the mix. If wake scheduled a replacement in the meantime, the obsolete callback also clears the replacement's pending marker and can leave two frames queued.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame callbacks have no identity to reject a request invalidated by stop
- confidence: sure

## A backwards clock reset freezes a capped ticker until the old time catches up
- where: src/engine/time/transport/ticker.ts:122 (ticker), src/engine/time/transport/ticker.ts:145 (frame)
- scenario: Drive a capped ticker with a custom now that resets at the start of a new timeline. After a sync at 10,000, stop it, reset now to 0 and wake it. Every new animation frame is skipped until now reaches the old grid, and the timer path can wait roughly ten seconds for the next attempt. The ticker should deliver frames on the new timeline so the transport can handle the clock reset.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the rate grid retains a timestamp from the previous clock origin
- confidence: sure

## Explicit timer grain is ignored when an animation frame override is present
- where: src/engine/time/transport/ticker.ts:101 (ticker)
- scenario: Reuse ticker options containing a raf override but set grain to timer for a background loop. It still calls the raf override and depends on animation frames, despite grain explicitly selecting setTimeout.
- evidence: read
- severity: low
- fix:
- size: line
- cause: raf override takes precedence over the explicit source selector
- confidence: sure

## Files read

src/engine/time/transport/book.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 21 findings, files read: 3 -->
