## An empty transport forgets the grid it should restore when it runs backward
- where: src/engine/time/grid.ts:151 (GridLine.shed)
- scenario: Start an empty history-free transport with grid 100, sync to mix time 200, set grid 50, and sync forward once. Set rate to -1 and sync back to mix time 150, a supported path for an empty transport. The forward sync discarded the initial mark, so the transport still reports grid 50 before the write at 200, where grid 100 was in force.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: pruning at the current time assumes the clock cannot reverse
- confidence: sure

## Reassigning the current grid size leaves its cells anchored at the old origin
- where: src/engine/time/grid-set.ts:116 (writeGrid)
- scenario: Create a standalone mix with grid 100, sync at 0 and 130, then assign mix.grid = 100. The documented write should start new 100 ms cells at 130. The early return leaves the mix sampling at 100 and makes next(130) answer 200 instead of 230.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equal size treated as equal phase when the origin is implicit
- confidence: sure

## A held grid can become active earlier than its write when a reverse drive stops
- where: src/engine/time/grid-set.ts:192 (commitGrids)
- scenario: On a taped mix with initial grid 100, sync from 0 to 500 without host calls, start a reverse drive, and write grid 40 at 500. Sync backward to 450, where the held write is correctly out of force. Set rate to 0 and sync again. With no calls ahead the drive ends and promotion installs the 40 ms grid at 450 using origin 500, changing the sampled time from 400 to 420 while the clock stands still. The write originally only applied from 500.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: promotion substitutes the current time for the held mark's effective time
- confidence: sure

## A wake listener can make a held transport grid write skip the next member
- where: src/engine/time/grid-set.ts:121 (writeGrid)
- scenario: Seek back on a taped transport with two members and sync short of its next recorded call, so a grid write takes the held path. With both members ready to be woken, let the first member's onWake listener drop itself. Its removal shifts the second member into the first slot of the live members array while that array is being iterated. The second member sees the new grid but receives neither the stir nor its own wake for the change.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: synchronous member wake inside live array iteration
- confidence: sure

## The grid starts the next cell early and next reports a different transition time
- where: src/engine/time/grid.ts:173 (snap)
- scenario: With the 30-day interval used in the ticker grid tests and origin 0, sample one millisecond before the first boundary. The fixed 1e-9 adjustment amounts to about 2.6 ms at this grid size, so the sample rounds up to day 30. A next call at four milliseconds before the boundary still schedules day 30 itself, after the sample has already changed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: fixed fractional-cell tolerance exceeds timestamp rounding error
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 5 findings, files read: 2 -->
