## A coarse sync starts a scheduled fade after a reversing voice already ran out
- where: src/engine/mix/move.ts:322 (visitOne)
- scenario: Start a 1000 ms voice at 0. At time 100, ramp it from +1 to -1 over 100 ms and call `fade({ at: 400, over: 200 })`. Sync straight to 500 → the voice starts the authored fade at 400. With a sync at 200 to land the turn, the natural backward exit at 300 wins. The natural exit should win in both cases.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the scheduled fade tests endsAt before the ramp turn is applied, and the separate crossing check only covers the initial direction
- confidence: sure

## A child loses its pre-turn exit when its owner eases to a stop in the same sync
- where: src/engine/mix/turn-exit.ts:19 (exitBeforeTurn)
- scenario: Start a plain owner and a 125 ms child at 0 without history. At 100 ms ramp the owner from +1 to 0 over 280 ms and the child from +1 to -1 over 200 ms of owner time. Sync straight to 380 ms. The child crossed its forward end while the owner was moving, then turned back into its passes by the time the owner stopped at 240 ms of owner time. It stays live on the coarse sync, while intermediate syncs retire it at its first exit.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the owner direction at the final sample gates an earlier crossing
- confidence: sure

## A plain child misses its forward end when only its owner reverses
- where: src/engine/mix/move.ts:305 (visitOne)
- scenario: Start a plain owner and a 125 ms child at 0 without history. At time 100 ramp only the owner from +1 to -1 over 200 ms. Sync straight to 300 → the owner has carried the child past its end and then back to child time 100, so the child remains live. A sync at 150 sees the same clock at child time 137.5 and retires the child. The first forward exit should count in either case.
- evidence: read
- severity: medium
- fix: src/engine/mix/turn-exit.ts
- size: design
- cause: historical exit detection requires a turn on the child's own ramp
- confidence: sure

## A gridded final mix delays announcement expiry for the whole transport
- where: src/engine/mix/move.ts:94 (moveTo)
- scenario: Give a transport 100 ms of in-memory history and join an ungridded mix followed by an idle mix with a 1000 ms grid. At time 0 announce a mark on the first mix, then sync to 200. The last mix has no move in that grid cell, so the transport still lists the mark at 0 after it has aged out of history. Swap the mix order and the same sync removes it.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts, src/engine/time/transport/transport.ts
- size: function
- cause: transport-wide cleanup runs only inside the final member's move
- confidence: sure

## Files read

src/engine/mix/each.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts
src/engine/mix/sent-frames.ts
src/engine/mix/turn-exit.ts

<!-- done: 4 findings, files read: 5 -->
