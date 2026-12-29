## A take can cancel a same-frame hit before its turn and the booker still hands it over
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: Two already-started voices have hits at mix time 100, the booker has ahead: 0 and late: 0, and the mix syncs at 100. The first hit's take calls seek(50) on the other voice, whose hit is now in the future. The second queued hit skips stillDue because its captured time equals now, and take receives it anyway. The moved hit should wait until its new crossing.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revalidation excludes the current boundary
- confidence: sure

## A retraction callback can invalidate the first take in the same sync
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: With ahead: 50, sync at 0 to book one voice's hit at 40. A second voice's named mark at 70 enters the window at the sync at 25. Before that sync, slow the hit voice so its hit leaves the window, and have the hit's returned cancel callback fade the marked voice with over: 0. Book.marks queues the mark before Book.hits retracts the old hit and removes the marked voice. If the mark is the first item in the due batch, took is false and the stale mark is handed over. The new take should reflect the change made by the retraction.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: due validation only accounts for earlier take callbacks
- confidence: sure

## An immediate reversal at sync can hide a hit crossed during a stalled frame
- where: src/engine/time/transport/book-items.ts:33 (furthest)
- scenario: A voice runs forward from 0, with a hit at 100. The hit booker syncs at 0 and 120 with ahead: 50 and late: 40. A booker registered before it handles a separately tagged announcement at 120 and sets the hit voice's rate to -1. The hit voice reads 120 at the current frame and 70 at the end of the window. furthest starts from 70 and finds no ramp turn, and latePeak finds no replaced ramp that crossed zero. The scan drops the hit although the voice crossed it 20 ms ago.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: scan maximum omits the current-window endpoint at a rate reversal
- confidence: sure

## Seeking into the backward leg of an instantaneous reversal forgets hits already reached on the forward leg
- where: src/engine/time/transport/book-items.ts:52 (playedTo)
- scenario: With history enabled, play a voice through its hit at 130, set its rate to -1 at mix time 150, and let the mix reach 200. Seek the mix back to 185, when the voice is still running backward at voice time 115. Set the voice's rate to 1 on that branch. playedTo initializes seenTo to negative infinity because there is no ramp turn. The booker takes the hit again at the next crossing, even though the mix seek landed after the hit's original crossing and the ordinary rate reversal should leave it counted.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: seek watermark only looks for ramp peaks
- confidence: likely

## Replacing a ramp after its low point can hide a late forward hit
- where: src/engine/time/transport/book-items.ts:38 (lowest)
- scenario: Start a voice at elapsed 100 and ramp its rate from -1 to 1 over 100 ms. It reaches elapsed 75 at mix time 50, then crosses a hit at elapsed 80 going forward around mix time 72. The hit booker syncs at 0 and 90 with ahead: 0 and late: 90. At the second sync, an earlier booker handles a separately tagged announcement and sets the voice rate to 2. The old ramp is gone from the active clock. lowest sees endpoints of 100 and 91 and no current turn, so scan skips the hit at 80 even though it crossed forward within the late window.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: historical scan minimum overlooks replaced ramp troughs
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts

<!-- done: 5 findings, files read: 2 -->
