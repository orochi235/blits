## A compatible pair of held grid writes loses the transport grid at promotion
- where: src/engine/time/grid-set.ts:185 (commitGrids)
- scenario: On a taped shared transport with a member's own 50 ms grid and no transport grid, seek back with an unrelated recorded call still ahead. Turn the member grid off, then set the transport grid to 25 ms. Both assignments succeed and the member samples on the shared 25 ms grid. Play past the last recorded call. Promotion checks the shared write against the member's recorded 50 ms before promoting its held off write, so the shared write is discarded and the member ends up with no grid. The accepted pair should survive promotion when the tape made no intervening grid changes.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: promotion validates the transport before applying its members' pending grid changes
- confidence: sure

## Writing the same grid interval does not restart its cells
- where: src/engine/time/grid-set.ts:113 (writeGrid)
- scenario: Create a standalone mix with a 100 ms grid, sync to mix time 130, and assign mix.grid = 100. The public setter says writes count their cells from the current clock time, so the sampled time should become 130 and the next forward boundary should be 230. The write is discarded, leaving sampled time at 100 and the boundary at 200.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: omitted origin is treated as an unchanged origin
- confidence: sure

## A grid held at a later time can suppress a write while running backward
- where: src/engine/time/grid-set.ts:112 (writeGrid)
- scenario: On a taped standalone mix with a 100 ms grid, start a reverse drive at mix time 500 and set the grid to 50 ms. Run back to 425. The held mark begins at 500, so the mix correctly reads a 100 ms grid at 425. Assign 50 ms again at 425. The setter returns early against the held 50 ms mark at 500, and the mix still reads 100 ms even at the time of the new write. The write should establish a 50 ms grid from 425.
- evidence: read
- severity: medium
- fix: —
- size: function
- cause: write deduplication compares against the held mark without checking its effective time
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 3 findings, files read: 2 -->
