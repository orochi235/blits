## Reassigning a grid keeps the old cell origin
- where: src/engine/time/grid-set.ts:113 (writeGrid)
- scenario: Start a standalone mix with a 100 ms grid, sync at 150 ms, then assign `mix.grid = 100`. Sampling still uses the cell starting at 100 ms and `mix.next(150)` still gives 200 ms. The public setter says the write counts cells from the current clock time, which would give a cell starting at 150 ms and a next boundary at 250 ms. The same early return skips the tape entry.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: equality check ignores the implicit origin
- confidence: sure

## A recorded transport grid overrides a held member grid during replay
- where: src/engine/time/grid.ts:183 (gridMarkOf)
- scenario: On a taped transport, record the transport taking a 40 ms grid at 500 ms and another call at 900 ms. Seek to 200 ms and hold a 20 ms grid on one member. Play to 600 ms. The member switches to the recorded 40 ms grid even though the later call keeps the override held. With the levels reversed, the held 20 ms transport grid wins. The grid replay rule gives precedence to the held host grid while it is in force, regardless of which level owns it.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: design
- cause: lookup gives the transport unconditional priority over a member override
- confidence: sure

## A bare transport loses the grid it needs when its clock runs backward
- where: src/engine/time/grid.ts:153 (GridLine.shed)
- scenario: Create a transport with a 100 ms grid and no mixes or history. Sync at 0 and 100 ms, change the grid to 50 ms, and sync at 200 ms. Set its rate to -1 and sync at host time 350 ms. At mix time 50 ms, `transport.grid` still reports 50 ms. The old 100 ms setting should apply before the write at 100 ms. The forward sync shed the original setting and lookup uses the remaining mark even before its start.
- evidence: read
- severity: low
- fix: src/engine/time/transport/transport.ts
- size: design
- cause: pruning assumes a historyless clock cannot revisit earlier times
- confidence: sure

## Files read

src/engine/time/grid-set.ts
src/engine/time/grid.ts

<!-- done: 3 findings, files read: 2 -->
