## Hits disappear when a short voice starts and finishes between booker syncs
- where: src/engine/time/transport/book.ts:258 (Book.hits)
- scenario: Sync at 0 with a booker whose late window is 100 ms, cue a voice that runs from 10 to 40 with a hit at 20, then sync at 60. The mix hands over the retired voice, but since the booker never tracked it while live it skips the hit instead of taking it at the outside clock's now with 40 ms of lateness.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: retired scan requires an existing track
- confidence: sure

## Canceling a booker from a mark retraction can still deliver hits
- where: src/engine/time/transport/book.ts:123 (Book.sync)
- scenario: Book a future mark with a cancel callback that calls Booker.cancel(), then move the mark beyond the booking window while a voice hit comes into range. The marks scan invokes the callback and unhooks the booker, but sync still scans the hit and takes it because it captures the epoch after the scans. The canceled booker can leave that new booking outstanding.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: cancellation guard starts after retraction callbacks
- confidence: sure

## A host clock restart can book a hit again after the outside clock played it
- where: src/engine/time/transport/book.ts:309 (Book.scan)
- scenario: At host and audio time 1000, book a hit for 1050. Let the audio clock reach 1100 while the mix is idle, then restart host timestamps at 0. The mix rebases and puts the hit 50 host ms ahead. The booker compares the old host timestamp 1050 to the new host timestamp 0, retracts the already played booking, and takes the hit again for audio time 1150.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: playback status compared across host clock origins
- confidence: sure

## Resuming a paused pace can move a mark that already landed
- where: src/engine/time/transport/pace.ts:189 (Pace.firstKept)
- scenario: In a mix without history, start a live voice at mix and host time 100 and pause the mix there. Sync at host time 200 and resume. The voice's start fixes the retention boundary at mix time 100, but shedding removes the pause clock as soon as the resume clock anchors at that same mix time. The start mark now maps to host time 200, although it originally mapped to host time 100.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: inclusive eviction discards the first clock at a plateau
- confidence: sure

## A bare transport returns the wrong host time for a descending clock
- where: src/engine/time/transport/pace.ts:95 (Pace.timeOf)
- scenario: Use a standalone transport with no members or history, sync at 100, set its rate to -1, then ask when(50). The retained descending clock reads 50 at host time 150, but timeOf delegates to a forward-crossing inverse that returns the anchor timestamp 100.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/pace.ts
- size: function
- cause: forward-only inversion of a descending pace
- confidence: sure

## Stopping a ticker with a custom RAF can cancel an unrelated browser frame
- where: src/engine/time/transport/ticker.ts:129 (ticker)
- scenario: In a browser test, supply a scripted raf with its own numeric IDs and omit caf. If a page frame has the same pending native ID as the scripted request, ticker.stop() sends the scripted ID to the native cancelAnimationFrame and drops the unrelated page frame. The ticker already uses its request counter to ignore the scripted callback when it arrives.
- evidence: read
- severity: low
- fix: src/engine/time/transport/ticker.ts
- size: line
- cause: custom request IDs sent to the native cancellation API
- confidence: sure

## A voice cued partway through can book hits from before it starts
- where: src/engine/time/transport/book.ts:363 (Book.timeOfHit)
- scenario: At host time 50, cue a forward voice for host time 100 with seek: 50 and a hit at voice time 25. With 100 ms of lookahead, the booker extrapolates the voice clock behind its start and schedules the hit for host time 75. The voice starts at 100 already past the hit and never crosses it while playing forward.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: hit time checked against the voice end only
- confidence: sure

## A stalled frame can miss a hit crossed before a voice reverses
- where: src/engine/time/transport/book.ts:316 (Book.scan)
- scenario: Sync at 0 with no lookahead and a 100 ms late window, then ramp a forward voice from rate 1 to -1 over 100 ms. With the next sync at 90, the clock has fallen back to voice time 9 after peaking at 25. A hit at voice time 20 crossed within the late window, but the scan searches for the turn only from the current mix time to the end of the lookahead.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: peak scan excludes the gap since the previous sync
- confidence: sure

## A retraction can invoke the same cancellation callback twice
- where: src/engine/time/transport/book.ts:310 (Book.scan)
- scenario: Return a Taken.cancel callback that releases its scheduled resource and cancels its booker. Move the hit with a rate change before it plays. The scan invokes Taken.cancel while its booking still sits in the track. Booker.cancel then sees that same future entry and invokes the callback a second time.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: booking remains registered during its cancellation callback
- confidence: sure

## Files read

src/engine/time/transport/book.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 9 findings, files read: 3 -->
