## A failed forward seek can bring a dropped mix back onto its transport
- where: src/engine/history/seek/seek.ts:426 (seekTo)
- scenario: Put two mixes on a transport with history, sync, drop one, then seek forward before the next sync. Have the remaining mix's span fit callback throw during the seek's final move. Rollback restores the original tape depth, which includes the drop, then calls backTo at the original frame's exact time. That calls undrop with exact=true and reattaches the mix dropped in that frame. The transport should still have only the surviving mix after the throw.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rollback routes through exact-frame rewind, which undoes drops in the target frame
- confidence: sure

## A failed forward seek discards the grid held over the tape
- where: src/engine/history/seek/seek.ts:353 (seekTo)
- scenario: Record a future cue, seek back, and assign a different grid while that cue is still ahead. Then seek forward into a span fit callback that throws. The seek releases the held grid before its rollback state is captured. After the exception, grid and sampling use the recorded setting even though the failed seek should leave the host's held setting in force.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: held grids are released outside the seek transaction
- confidence: sure

## A hold reports the wrong reach after preparing an archived frame
- where: src/engine/history/seek/entry.ts:57 (reachOf)
- scenario: With a history store, let an old frame page out, then prepare it using prepare({ frame: savedSeq }). For a frame no longer in memory, prepare uses -Infinity as the load time. Hold.reach tests that sentinel as a real seek destination, catches its rejection, and reports the in-memory boundary even though the loaded page makes older times reachable.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: the preparation request's load key is used as a seekable time
- confidence: sure

## A seek within a grid cell can start a child before the mix samples again
- where: src/engine/history/seek/seek.ts:659 (back)
- scenario: Use a 100 ms grid, pause a span at mix time 0, and seek its handle past a child's start so the child waits for the next move, as in the owner-leap regression. Sync to 100, then seek the mix back to 50. The seek restores the child to pending from frame 0, then runs move at sampled time 0 and settles the leap, starting the child. A normal sync to 50 from the same state would still be in the same grid cell and leave the child pending.
- evidence: read
- severity: medium
- fix: src/engine/mix/each.ts
- size: function
- cause: intermediate rewind moves every mix based on transport time alone
- confidence: sure

## A new owner leap can erase a leap needed for a seek within the history window
- where: src/engine/history/seek/leaps.ts:27 (surviving)
- scenario: Set history.ms to 100. At frame 0 seek a paused span forward over a child's start, leaving the child pending as in the owner-leap regression. Next sync at 120 and seek the same span forward again. The second leap discards the first because its time is below 20, even though Frames retains frame 0 as the basis for a seek to 25. On that rewind, stateAt sees the child past its start and restores it directly as live. With the leap retained it would be restored pending and go through the child start and fit logic during the move to 25.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: age check discards the leap on the retained predecessor frame
- confidence: sure

## Files read

src/engine/history/seek/effects.ts
src/engine/history/seek/entry.ts
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 5 findings, files read: 4 -->
