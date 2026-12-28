## Pressing Blackout again briefly relights a blacked-out stage
- where: site/src/live/examples/light-board-looks.ts:114 (select)
- scenario: Select Blackout, let it settle, then press Blackout again while the show is playing. The old black master fades down while a new black master fades up. At the midpoint both have half weight, so multiply passes roughly a quarter of the stage light through. The stage should stay black throughout.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: re-cueing an already selected blackout through two independent fades
- confidence: sure

## Rapid look changes cut visible spots before their fades finish
- where: site/src/live/examples/light-board-looks.ts:98 (room)
- scenario: Let the automatic Warm look settle, select Chase, then select Warm again before the 900 ms crossfade ends. Two outgoing Warm spots and three Chase spots occupy five of six slots. The new Warm asks for two, so room immediately removes one of the still-visible outgoing Warm spots. Its beam snaps off even though look changes are supposed to fade it out.
- evidence: read
- severity: medium
- fix: site/src/live/examples/light-board.ts
- size: design
- cause: fixed layer reservation evicts a visible fading voice
- confidence: sure

## The GPU difference count stays stale when a paused demo settles on blur
- where: site/src/live/examples/stack-order.ts:404 (due)
- scenario: In the GPU demo, pause on an ordered blend frame that shows differences, wait for the count to update, then switch focus away. The loop ramps both mixes' gains to zero at the same transport time, and the GPU redraws until both discs disappear and the difference view has no pink pixels. The percentage still reports the old nonzero count because the pair and time never change. At rest it should read 0%.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: count cache ignores mix gain
- confidence: sure

## Files read

site/src/live/examples/light-board-looks.ts
site/src/live/examples/light-board.ts
site/src/live/examples/sequence.ts
site/src/live/examples/stack-order.ts

<!-- done: 3 findings, files read: 4 -->
