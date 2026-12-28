## A nested ramp projects the later of two crossings when its parent runs backward
- where: src/engine/time/map.ts:56 (through), src/engine/time/map.ts:90 (turnAt)
- scenario: Let an outer owner and its inner owner run at rate 1 from mix time 0. At 100 ramp the inner owner from 1 to -1 over 200 owner ms. At mix time 280 set the outer owner's rate to -1. The inner owner reads 137.5 at outer times 150 and 250. A pending child starting at 137.5 next meets its start at mix time 310, when the outer owner reads 250. `nextReach(child, 0)` picks outer time 150 before converting either answer to mix time, projecting the start at 410.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: orders crossings before mapping them through a reversing owner
- confidence: sure

## A keep seek off a held end freezes state at the start of the hold
- where: src/engine/time/map.ts:511 (lastJump), src/engine/time/map.ts:1084 (endReached)
- scenario: Use the plateau and stateful 100 ms child from the remap cases in `test/time-map.test.ts`. The child reaches elapsed 100 at mix time 100, and the owner's remap holds it there through mix time 300. At 200 seek the owner to 400 with `state: 'keep'`. The child leaves its end at 200 and should step through 200. The continuous crossing at the plateau's far edge is cut off by the seek, and `lastJump` excludes the seek because elapsed was exactly 100 before it. `endReached` falls back to the first arrival at 100.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: strict seek-crossing check excludes departure from the exact end
- confidence: sure

## A nested fade can subtract the same anchored start delay twice
- where: src/engine/time/map.ts:752 (ownerRead)
- scenario: Let a root owner's remap hold child time 100 from mix time 100 through 300. Anchor an inner owner to an external mark at mix time 200, so it starts at local time 100 with a floor of 200. Give it a rate-1 subowner starting at its local time 0 without a remap. When placing a child's 50 ms anchored fade to finish at the subowner's opening, `ownerRead` asks what the subowner would read at mix time 150. The subowner subtracts 100 for the inherited floor, then its parent subtracts the same 100 again. The child is placed at local time -150 instead of -50.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: each recursive call compensates for the same inherited start floor
- confidence: sure

## A remap step can report a crossing on a clock it skipped
- where: src/engine/time/map.ts:332 (metOn), src/engine/time/map.ts:373 (met)
- scenario: In the chain recorded as seed 7102 in `docs/TODO.md`, a stepped owner remap jumps from 475 to 550. The child's outgoing stint would have crossed the requested elapsed value at a local time inside that gap, but a sought stint applying at 550 lands short of it. The search accepts the outgoing stint because the inverted local time is below 550, then maps it to the same mix time as the jump. Both `crossing` and `endReached` count a crossing even though the child stayed short.
- evidence: read
- severity: medium
- fix: src/engine/time/map.ts
- size: function
- cause: validates the stint at the inverse local time instead of the landing of a discontinuous remap
- confidence: sure

## Files read

src/engine/time/map.ts

<!-- done: 4 findings, files read: 1 -->
