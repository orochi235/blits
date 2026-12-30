## An earlier take can invalidate an item due at the current sync without stopping its take
- where: src/engine/time/transport/book.ts:205 (Book.sync)
- scenario: Book an announcement at host time 90 and a live voice hit at 100 with a 20 ms late window and no lookahead. Sync from 80 to 100. The announcement's take cuts that voice with an immediate fade at 100, so the hit is at the exclusive stop and timeOfHit would reject it. The hit is still handed over because revalidation is limited to items strictly ahead of the sync. The same gate leaves stale timestamps on already-due items that an earlier take retimes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revalidation gated on original timestamp
- confidence: sure

## Retimed takes can be delivered out of timestamp order
- where: src/engine/time/transport/book.ts:199 (Book.sync)
- scenario: A sync sees an announcement now and tagged hits at +40 and +60 on separate voices. The announcement's take slows the first voice so its hit moves to +80, still inside a 100 ms lookahead. stillDue updates it to +80, but the single sort performed before any takes makes it run before the +60 hit. This breaks the timestamp ordering callers get for an unchanged batch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: sorting precedes callback-driven retiming
- confidence: sure

## A take that advances the mix through a nested sync leaves the outer batch using the old clock
- where: src/engine/time/transport/book.ts:205 (Book.sync)
- scenario: Extend the supported nested-sync case in book-edges.test.ts. Use a clock that follows the sync timestamp, a 100 ms lookahead, a 40 ms late window, and hits at 50 and 60. While taking the first hit on sync(0), call sync(80). The inner scan already sees the track scanned through 100 and does not take the second hit. The outer scan resumes and gives the scheduler time 60 with lateBy 0 using its captured host and outside readings of 0. The second hit is now 20 ms late and should be handed over at outside time 80 with lateBy 20.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: nested sync leaves captured clock readings in use
- confidence: sure

## A hit rescheduled by a take can fire twice after one forward crossing
- where: src/engine/time/transport/book.ts:211 (Book.sync)
- scenario: At sync(0), a running voice reads 20 and has a hit at elapsed 50. An earlier announcement's take seeks the voice back to 0. stillDue correctly moves the hit from host time 30 to 50 and hands it over, but the booking and track still carry the jump count from before the seek. On the next sync at 60, with an outside clock also reading 60 and late at least 10, scan treats the seek as newer than the booking, deletes the played booking, and rescans from elapsed 0. It takes the same crossing at 50 again as a late hit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: retimed hit keeps its pre-seek track generation
- confidence: sure

## A mix seek during a backward leg forgets the hits played before an immediate rate reversal
- where: src/engine/time/transport/book-items.ts:52 (playedTo)
- scenario: With history, play an ordinary voice forward past its hit at elapsed 95 up to 100, write handle.rate = -1, and sync to mix time 120. Seek the mix back to 110, where the voice is already running backward and reads 90. playedTo returns -Infinity because it looks for zero crossings inside ramps only. Resume the mix, let the voice run backward to 80, then write handle.rate = 1. The booker takes the hit at 95 again even though its previous forward crossing predates the mix's seek destination.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: played high-water mark omits rate-write reversals
- confidence: likely

## A same-batch retraction can invalidate the very first take
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: Book a voice's custom mark B at 100 so its take returns a cancel function. Add a second voice whose only matching mark A in the next window is at 80. Slow B so its mark moves outside the next window, then sync at 60 with a 50 ms lookahead. marks queues A from the list and then retracts B in its cleanup loop. If B's cancel immediately fades A's voice, A never reaches its mark. The first take still hands over A at 80 because no take has run yet and stillDue is skipped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: only takes trigger revalidation
- confidence: sure

## A late booking cannot be canceled at the outside time it was actually given
- where: src/engine/time/transport/book.ts:217 (Book.sync)
- scenario: Let a host frame stall so an announcement at 100 is first seen at 120 with late set to 40. The take schedules it at the outside clock's current reading and returns a cancel function. Call booker.cancel before the outside clock advances. The cancel function is skipped because the booking was marked played before take and its stored time is the old prediction. The outside clock has reached exactly the given time, so the same equality rule used for an on-time take should retract it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: late booking stores the prediction and assumes playback
- confidence: sure

## A forward voice seek cancels an unchanged hit waiting on a suspended outside clock
- where: src/engine/time/transport/book.ts:577 (Book.scan)
- scenario: Schedule a live voice's hit at 100, leave the outside clock behind at 90, and sync at 105 then 110. The mix has passed the hit as planned and the booker keeps it queued. Now seek the voice forward to elapsed 150 and sync at 115 while the outside clock is still at 90. scan cancels the past booking solely because the jump count changed, and countFrom prevents rebooking it. The forward seek did not alter the crossing already reached at 100, so the queued hit should play when the outside clock resumes.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: voice seek invalidates every queued past hit
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts

<!-- done: 8 findings, files read: 2 -->
