## A matching member grid is discarded while the transport grid is on
- where: src/engine/time/grid-set.ts:56 (joinGrid), src/engine/time/grid-set.ts:106 (writeGrid)
- scenario: Make a transport with grid 100 and give a member an explicit grid of 100, either at construction or by writing its grid afterward. Turn off the transport grid. The member now samples continuously because both entry points discarded the explicit setting. The transport's documented fallback should restore the member's own 100 ms grid.
- evidence: read
- severity: medium
- fix: test/engine/time/grid.test.ts
- size: function
- cause: equal settings short-circuit before storing the member grid
- confidence: sure

## An empty transport ignores its own grid when answering next
- where: src/engine/time/grid-set.ts:162 (nextFrameOn)
- scenario: Sync an empty transport with a 100 ms grid at host times 0 and 30, then call next(30). It returns 30 although the transport clock's next cell starts at 100. It also returns 30 if the clock is paused there, where no cell can be reached.
- evidence: read
- severity: low
- fix: src/engine/time/grid.ts, test/engine/time/grid.test.ts
- size: function
- cause: empty-member shortcut ignores transport grid and pace
- confidence: sure

## An inert ungridded member prevents a ticker from waiting for active grid boundaries
- where: src/engine/time/grid-set.ts:163 (nextFrameOn)
- scenario: Add a transport to a ticker with one animating member on a 100 ms grid and one inert member with no grid. The inert member always contributes the current timestamp, so the ticker syncs again between the active member's cell boundaries. The transport should schedule against the members that need a frame.
- evidence: read
- severity: medium
- fix: test/engine/time/transport/ticker-grid.test.ts
- size: function
- cause: minimum includes inert members
- confidence: sure

## A recorded transport grid masks a member grid held over the tape
- where: src/engine/time/grid.ts:185 (gridMarkOf)
- scenario: On a taped transport, record a shared grid of 40 at time 500 and another host call at 700. Seek to 200 and set a member grid of 25 while the shared grid is still off. Play to 560. The host's 25 ms grid is still held because a call remains ahead, but the member samples 540 using the recorded shared grid instead of 550 using the held grid. The held setting should control the member until it is dropped or resolves against the tape.
- evidence: read
- severity: medium
- fix: test/engine/time/grid.test.ts
- size: function
- cause: shared grid precedence ignores held member overrides
- confidence: sure

## The next wake can skip a recorded grid change after a seek
- where: src/engine/time/grid-set.ts:153 (nextFrameAt)
- scenario: Start a taped mix on a 100 ms grid, change it to 10 ms at mix time 250, advance, then seek to 225 and resume at rate 1. At 225, next computes its upper edge as 300 because the 250 setting has been cut from the line and remains on the tape. A ticker can sleep through the grid change and the intervening 10 ms cells. The next wake should be no later than when the recorded write is reached.
- evidence: read
- severity: medium
- fix: test/engine/time/grid.test.ts
- size: function
- cause: scheduling uses grid marks already applied and omits upcoming tape calls
- confidence: sure

## A grid write after a bare transport seeks back can silently do nothing
- where: src/engine/time/grid-set.ts:112 (writeGrid)
- scenario: Sync an empty transport with grid 100 to time 200, write grid 50, then seek directly to 100 before another sync. The getter reads 100 from the line at that time. Write 50 there. The setter compares against the latest mark at 200, returns early, and leaves the getter at 100. It should install grid 50 at time 100.
- evidence: read
- severity: medium
- fix: test/engine/time/grid.test.ts
- size: line
- cause: no-op check compares against the newest mark instead of the effective setting
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 6 findings, files read: 2 -->
