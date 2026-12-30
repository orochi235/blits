## A take can move a hit due at this sync and the batch still hands it over at its old time
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: Sync at host 100 with ahead 0 and late 30. An announced mark at 90 and a voice hit at 100 are in the batch. The mark's take seeks the hit's voice back so the hit is now in the future. The hit bypasses stillDue because its original time equals now, so take gets the stale hit at 100 instead of waiting for its new crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: due-item revalidation excludes the current timestamp
- confidence: sure

## A mark already due on a suspended outside clock survives a seek that moves it out of the booking window
- where: src/engine/time/transport/book.ts:465 (Book.marks)
- scenario: Book a voice mark at host 100, then sync just past 100 while the outside clock lags by 30 ms, so the booking is still queued and b.past is true. Seek the voice back far enough that the mark's new host time lies beyond ahead. On the next sync the mark is absent from listed, so the b.past branch only checks for a clock jump and leaves the old take queued. The outside clock can play it at the old time before the new time comes into range. A voice seek that moves the mark should cancel its old queued take immediately.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: unlisted due marks skip the voice timing check
- confidence: sure

## A hit retimed during another take can be played twice after a voice seek
- where: src/engine/time/transport/book.ts:263 (Book.stillDue)
- scenario: With ahead 100, late 40, and synchronized clocks, sync at 20. A take for an item at 40 seeks a second voice from elapsed 20 back to 10. Its hit at elapsed 60 is retimed from host 60 to 70 and taken at 70, but its booking and track still carry the pre-seek jump count. The next sync at 80 sees the jump, discards the already played booking, rescans from elapsed 10 at the previous sync and hands the same crossing over again as a hit 10 ms late.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revalidation uses the new crossing without reconciling seek bookkeeping
- confidence: sure

## A cancellation during scanning can leave the first take in the batch at a stale time
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: With ahead 40, book voice B's mark at 30 on sync 0. Voice A's mark at 50 first enters the window on sync 20. Slow B before that sync so its mark leaves the window. The marks pass queues A, then retracts B in its unlisted-booking cleanup. B's returned cancel callback slows A enough to move A's mark past 60. With A first in the due batch, took is false and it is handed over at the old time of 50. It should wait until its new time comes into range.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revalidation tracks earlier takes but ignores earlier cancel callbacks
- confidence: sure

## The first booker sync misses a late hit that crossed before a reversal
- where: src/engine/time/transport/book.ts:605 (Book.scan)
- scenario: Start a voice at rate 1 with a hit at elapsed 49 and ramp to -1 over 200 ms. Attach a booker after the mix's sync at 0, with ahead 0 and late 100, and let its first sync be at 120. The hit crossed at about 86, within late, and the voice peaked at 50 at host 100 before falling to 48. The first booker sync substitutes the current time for prev, so latePeak never sees the peak. The upper scan bound is 48 and the hit is omitted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: first-scan peak search ignores the late window
- confidence: sure

## Seeking a reversing voice can suppress a hit on its next forward pass
- where: src/engine/time/transport/book-items.ts:52 (playedTo)
- scenario: Start a voice at elapsed 60 and ramp from rate 1 to -1 over 200 ms, taking a hit at elapsed 90 on the way up to its peak of 110. At host 140, seek the voice to elapsed 100 while it is reversing and ramp it back to rate 1 over 100 ms. The new excursion takes the voice below 90 before crossing 90 forward again. On the first sync after the seek, playedTo uses the old peak of 110 as the new track's seenTo, so the new forward crossing is suppressed even though a seek reset the hit's playback.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: reverse seek count searches peaks before the seek
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts

<!-- done: 6 findings, files read: 2 -->
