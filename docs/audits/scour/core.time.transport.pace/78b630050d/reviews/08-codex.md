## A backward frame can leave a boundary-waiting ticker stuck on the old clock
- where: src/engine/time/transport/ticker.ts:152 (frame)
- scenario: Use the scripted RAF clock pattern from ticker-edges.test.ts with a mix whose next boundary is 10100 after syncing at 10000. Reset the frame source to 0 and continue delivering 16 ms frames. The ticker skips every frame until the old 10100 boundary because it checks that boundary before the backward-clock reset. The clock reset should invalidate the cached boundary and let the mix sync and answer next on the new timeline.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: boundary gate precedes clock reset
- confidence: sure

## Closing during wake registration leaves a listener attached to a closed ticker
- where: src/engine/time/transport/ticker.ts:230 (add)
- scenario: A custom Ticked registers the wake listener and then runs a synchronous subscription hook which closes the ticker, before returning the unsubscribe. close sees no entry for this mix yet. add then puts the mix into the closed ticker, and another close exits without ever calling the unsubscribe.
- evidence: read
- severity: low
- fix:
- size: function
- cause: registration committed after reentrant close
- confidence: sure

## An unlimited late allowance loses announcements before the booker can take them
- where: src/engine/time/transport/announce.ts:79 (landAnnounced)
- scenario: Use the playground events booker's late: Number.POSITIVE_INFINITY on a mix without history. Announce a mark for host time 100 with a 10 ms lookahead, then sync at 80 and 110. The first scan is too early. At 110 the transport prunes the mark before the booker scans because landAnnounced ignores the infinite allowance. The booker should take it once, 10 ms late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: retention considers only finite late allowances
- confidence: sure

## A transport running backward retains every passed announcement without history
- where: src/engine/time/transport/announce.ts:86 (landAnnounced)
- scenario: Start a bare transport at 1000, set its rate to -1, then repeatedly announce a scored mark at the current host timestamp and sync to the next host timestamp. Each announcement has passed in host time, but its mix time is greater than the new now. The at > now clause therefore keeps every previous announcement indefinitely as the host clock advances. With no history, member, or booker, passed announcements should age out rather than accumulate.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: past announcement classified as future by descending mix time
- confidence: sure

## A ticker can draw before a grid boundary and skip the first frame that reaches it
- where: src/engine/time/transport/ticker.ts:152 (frame)
- scenario: Give the ticker the 100 ms grid from ticker-grid.test.ts, a scripted RAF, and fps: 60. Run frames at 0, 99.5, and 114. The one-millisecond boundary slack admits the 99.5 frame and the draw check reports a new sample although the grid still reads 0. This restarts the FPS grid at 99.5, so the 114 frame is skipped, delaying the new sample. The ticker should first draw the new sample on the 114 frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: frame interval jitter tolerance applied to sample boundaries
- confidence: sure

## A bare transport gives the wrong host time for its current reading in reverse
- where: src/engine/time/transport/pace.ts:139 (timeOf)
- scenario: Extend the bare-clock test in test/engine/time/transport/pace.test.ts. Sync at 0 and 100, set rate to -1, then sync at 125. With now equal to 75, when(75) falls through to timeOf. Its retained reverse clock is anchored at host 100 with elapsed 100, and firstReadOn returns the anchor for the lower elapsed value. This answers 100 even though time(100) is 100 and the retained clock actually reads 75 at host 125.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: current-time inverse falls through to forward-only clock search
- confidence: sure

## Files read

src/engine/time/transport/announce.ts
src/engine/time/transport/doze.ts
src/engine/time/transport/pace.ts
src/engine/time/transport/ticker.ts

<!-- done: 6 findings, files read: 4 -->
