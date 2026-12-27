## Motion history can prune an owned voice's earlier stint when its owner turns between frames
- where: src/engine/time/history-range.ts:40 (elapsedRange)
- scenario: Run a group and its child at rate 1 from local time 0. At owner time 100, change the child to rate 0.5. Let the owner reach 120, set its rate to -1, and ramp back to 1 over 400 ms. Sync at the start and end of that ramp, with a 400 ms history window. The owner reads 20 at the middle of the ramp but 120 at both synced frames, so there is no child control entry for switching stints. The range finds the owner's turn but extrapolates the child's newer clock to it, giving child time 60 as the lower bound. A read at the turn uses the earlier stint and reads 20. A motion can prune stretches that the retained window still needs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: mix-time control log used in place of owner-local stint boundaries
- confidence: sure

## A turning ramp can miss the exact endpoint of its forward leg
- where: src/engine/time/clock.ts:403 (crossingWith)
- scenario: At clock time and elapsed 0, ramp from rate 3 to rate -14 over 170 ms. The clock reads elapsed 45 at 30 ms. A directional timing query for the forward arrival at 45, such as a transport window with upper edge 45, should return 30. The inverse returns 30.000000000000004, while the leg limit is computed as 30. The comparison rejects the hit and reports Infinity for the upper edge.
- evidence: read
- severity: low
- fix:
- size: function
- cause: inconsistent rounding of the ramp turn in the inverse and its range check
- confidence: sure

## Files read

src/engine/time/clock.ts
src/engine/time/history-range.ts
src/engine/time/old-clocks.ts
<!-- done: 2 findings, files read: 3 -->
