## A voice that plays through between booking scans loses its late hits
- where: src/engine/time/transport/book.ts:508 (Book.hits)
- scenario: Sync at 0 with a booker configured for 150 ms of lateness, then cue a 100 ms voice with a hit at 50 ms. If the next sync is at 110, the voice has retired and its hit is 60 ms late. The retired scan looks up an existing track and skips the voice because no booking scan saw it live. The hit should still be taken, as it would be if another sync had seen the voice before it ended.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: retired scan requires an existing track
- confidence: sure

## Unlimited lateness prevents booking a reversing voice's hits
- where: src/engine/time/transport/book.ts:682 (Book.timeOfHit)
- scenario: Use late: Infinity to catch hits regardless of frame gaps, then cue a voice that ramps through zero with a hit on its forward leg. The first scan passes -Infinity as the search start. shortOf(-Infinity) produces NaN, so nextForward cannot match the actual crossing even when it is inside ahead. An unlimited late window should include that crossing.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: exclusive-bound arithmetic on negative infinity
- confidence: sure

## A stalled frame can miss the forward hit after a voice turns from reverse
- where: src/engine/time/transport/book-items.ts:38 (lowest)
- scenario: With ahead: 0 and late: 100, start a long voice at elapsed 100 and rate -1, then ramp to +1 over 100 ms. Sync at host 0 and 100. The voice dips to 75 at host 50 and crosses a hit at elapsed 90 on the way back up, about 11 ms before the second sync. The clock update has already replaced the sign-changing ramp, so lowest sees 100 at both ends and no current turn. The scan skips the hit below that bound instead of taking it late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book-items.ts, src/engine/time/transport/book.ts
- size: function
- cause: scan lower bound omits historical troughs
- confidence: sure

## The booker predicts future hits while the mix is running backward
- where: src/engine/time/transport/book.ts:494 (Book.hits)
- scenario: On a taped mix at time 100, leave a hit at mix time 200 unbooked, set the mix rate to -1, and sync again at host time 100 with a booker whose ahead window is 150 ms. The transport is now driven backward, but the booker projects the window with the underlying forward pace and converts the hit back to host time 200 with that same pace. It takes a hit that the mix will never reach on this run. A voice mark at the same future position is omitted by the drive-aware mark path.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts, src/engine/mix/hosts.ts
- size: function
- cause: booking window and hit timestamps bypass the transport drive
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts

<!-- done: 4 findings, files read: 2 -->
