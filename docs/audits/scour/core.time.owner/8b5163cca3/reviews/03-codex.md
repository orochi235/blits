## A trace across a grid toggle flattens the ungridded portion
- where: src/engine/time/grid.ts:182 (boundariesIn)
- scenario: Run a linear tween with a 10 ms mix grid, turn the grid off at 50 ms, and trace 0 through 100 ms without an explicit trace grid. The boundary list ends at 50, causing stepRun to hold the 50 ms value through 100 and report it exact. The tween keeps changing on the ungridded interval. The same problem affects an ungridded prefix before turning a grid on.
- evidence: read
- severity: medium
- fix: src/engine/trace/trace.ts
- size: function
- cause: any gridded interval selects the step-only path for the whole window
- confidence: sure

## The next-frame query searches forward on a reversing clock
- where: src/engine/time/grid-set.ts:100 (nextFrameAt)
- scenario: On a 10 ms grid, reverse a transport and ask for its next frame when raw mix time is 25 ms. Sampling holds at 20 until raw time falls below 20. The query instead asks when the clock reads 30, which cannot be the next sampling change while it is reversing.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts, src/engine/time/transport/transport.ts
- size: function
- cause: next boundary is always chosen in increasing mix time
- confidence: sure

## The next-frame query skips grid changes before the next cell edge
- where: src/engine/time/grid.ts:172 (nextBoundary)
- scenario: Record a change from a 10 ms grid to another grid at raw time 25 ms. Read back to the old setting, then query the next frame at raw time 24 while playing or projecting through the recorded change. The helper chooses 30 even though the new grid starts a cell at 25.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: next-boundary calculation ignores grid setting boundaries
- confidence: sure

## A held member grid can make a valid recorded transport write throw on playback
- where: src/engine/time/grid-set.ts:55 (setGrid)
- scenario: On a shared transport with a tape, record turning on a 20 ms transport grid while its member has no grid. Seek to before that write, set the member's grid to 10 ms, and sync through the recorded write. The member write is held over the tape, but replay validates the recorded transport write against that held mark and throws a grid conflict. Both writes were valid in their original contexts. The held setting and recorded setting need a defined precedence through replay and commit.
- evidence: read
- severity: medium
- fix: src/engine/time/grid.ts
- size: design
- cause: replay validates recorded settings against untaped overrides
- confidence: sure

## A backdated fade can refit a span using a clock written after the fade
- where: src/engine/time/span-clock.ts:59 (readingAt)
- scenario: Run a nested span under a forward owner. Reverse the owner, change the span's rate while the owner is reversing, then turn the owner forward again. Backdate an immediate fade of one child to the initial forward run while the span still has another child to fit. The rate write made while reversing applies from local time minus infinity, so the historical refit can use that later clock when reading the earlier fade time. The fit should use the clock written by the fade's mix timestamp.
- evidence: read
- severity: medium
- size: line
- cause: historical lookup leaves the clock write cutoff at infinity
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts
src/engine/time/owner.ts
src/engine/time/span-clock.ts

<!-- done: 5 findings, files read: 4 -->
