## A repeat grid assignment can leave a backward-running transport on the previous grid
- where: src/engine/time/grid-set.ts:112 (writeGrid)
- scenario: Sync a memberless, history-free transport with an initial 100 ms grid to mix time 300 and write a 40 ms grid there. Set rate to -1 and sync to mix time 250 without an intervening sync at or above 300. The active grid is 100 ms. Assign 40 ms again. The setter sees that the latest mark says 40 and skips the write, leaving the active grid at 100.
- evidence: read
- severity: low
- fix:
- size: function
- cause: no-op detection uses the latest mark instead of the mark in force
- confidence: sure

## Promotion loses a compatible pair of held grid changes
- where: src/engine/time/grid-set.ts:182 (commitGrids)
- scenario: Start a taped shared transport without a transport grid and give its member a 40 ms grid. Record an ordinary cue in the future and seek back. Turn the member grid off, then set the transport grid to 20 ms. Both writes succeed and the mix reads by the 20 ms grid while they are held. Play through the last call. Promotion tries the transport first, checks it against the recorded 40 ms member grid, and drops it before promoting the member's grid off. The mix ends up ungridded even though the two pending writes are compatible together.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: promotion validates the transport before applying the member write that clears the conflict
- confidence: sure

## A bare transport forgets its earlier grid before running backward into it
- where: src/engine/time/grid.ts:151 (GridLine.shed)
- scenario: Give a memberless transport a 100 ms grid, write a 40 ms grid at mix time 300, and sync forward once more. Then set its rate to -1 and sync back to 250. Shedding discarded the original grid on the forward sync. recordedAt stops at the sole surviving mark and reports 40 ms at 250 even though that grid starts at 300.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: grid retention assumes a history-free clock never returns below the current mix time
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 3 findings, files read: 2 -->
