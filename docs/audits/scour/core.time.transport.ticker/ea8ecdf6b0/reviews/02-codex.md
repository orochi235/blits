## Closing can invoke a mix's wake unsubscribe twice
- where: src/engine/time/transport/ticker.ts:320 (close)
- scenario: A Ticked adapter's wake unsubscribe runs shared teardown that calls the remove returned by ticker.add(adapter). When ticker.close() invokes that unsubscribe, the remove still sees the adapter registered, deletes it, and invokes the same unsubscribe again. Source cleanup can therefore run twice, even though removes are documented to do nothing after close.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: remove remains active during close callbacks
- confidence: sure

## The FPS cap can discard the first frame after a clock rollback
- where: src/engine/time/transport/ticker.ts:186 (frame)
- scenario: A 60 FPS ticker with a custom RAF syncs an active mix at stamps 0 and 30 ms. Its pacing grid advances to 16.67 ms. The next supplied stamp is 29 ms after a clock correction. The ticker detects 29 < 30, then skips the sync because 29 is only 12.33 ms past the pacing grid. The backward reading should sync and start a new pacing grid.
- evidence: read
- severity: medium
- fix: same file
- size: line
- cause: cap checks rollback against pacing grid instead of previous sync
- confidence: sure

## A mix that unregisters during its final sync can lose its final draw
- where: src/engine/time/transport/ticker.ts:210 (frame)
- scenario: A Ticked adapter syncs an animation, reports its finish time as its next boundary, and calls its ticker remove inside sync when it reaches that boundary. On the finish frame there is no new wake, and the adapter has produced its final pose. The remove deletes its deadline and registration before frame checks whether anything drew. If no other mix is due, ticker.after never renders the final pose.
- evidence: read
- severity: medium
- fix: same file
- size: function
- cause: draw eligibility checked against registrations after sync
- confidence: sure

## Files read

src/engine/time/transport/ticker.ts

<!-- done: 3 findings, files read: 1 -->
