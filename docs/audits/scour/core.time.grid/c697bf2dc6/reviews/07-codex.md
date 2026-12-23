## Reassigning the current grid skips the new origin and the tape write
- where: src/engine/time/grid-set.ts:113 (writeGrid)
- scenario: Start a mix with grid 100 and sync to mix time 150, then assign `m.grid = 100`. The next sample time stays at 100 and the next boundary stays at 200. The documented write starts counting from 150, so it should sample at 150 and step at 250. With history and a tape the write also disappears from replay. Likewise, seeking to a point with grid off and writing 0 while a recorded enable lies ahead fails to hold the grid off through that enable.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equality check compares spacing before resolving the write's origin or overlay
- confidence: sure

## A reverse-drive grid write can be skipped based on an inactive override
- where: src/engine/time/grid-set.ts:112 (writeGrid)
- scenario: Use a taped mix with grid 100, start running backward from mix time 500, and assign grid 50 there. Sync backward to 450. The held mark starts at 500, so grid 100 applies at 450. Assign grid 50 again at 450. The setter compares against the held 50 at 500 and returns, so even an immediate read at 450 still uses grid 100. This write should take effect at 450.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: write compares against the latest held mark regardless of its effective time
- confidence: sure

## A trace can count the same boundary repeatedly on a fine grid
- where: src/engine/time/grid.ts:212 (nextBoundary), src/engine/time/grid.ts:233 (boundariesIn)
- scenario: At mix time 32768, set `m.grid = 0.001` (the spacing used in the grid trace tests) and trace from 32768 to 32769 on the mix's grid. The first calculated edge is the floating-point sum `32768 + 0.001`. Subtracting the origin gives about 0.0009999999966, so even with the 1e-9 cell allowance, `snap` puts that computed edge back in the first cell. The next iteration returns the very same edge. The trace throws its point-limit error instead of advancing through roughly 1000 boundaries. A next-frame query at the repeated edge can also ask for a frame immediately instead of the next cell.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the computed upper edge can round back into its starting cell
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 3 findings, files read: 2 -->
