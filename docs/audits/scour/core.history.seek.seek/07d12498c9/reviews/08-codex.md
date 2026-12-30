## A failed forward seek reattaches a mix already dropped in the starting frame
- where: src/engine/history/seek/seek.ts:426 (seekTo)
- scenario: Sync a shared history transport, drop one member in that frame, then seek forward while another member's span fit throws during the move. The rollback restores the tape depth after the drop, but calls backTo at the exact starting frame. Its undrop restores drops in that frame as well as later ones, so the dropped mix is attached again even though the tape still stands after its drop.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rollback uses historical seek semantics for same-frame drops
- confidence: sure

## A failed jump can stamp the next ordinary frame with a jump that never happened
- where: src/engine/history/seek/seek.ts:415 (seekTo)
- scenario: Use the throwing span-fit setup from test/seek-regressions.test.ts with seek mode 'jump'. When the final move throws after transport.jump, rollback restores the sequence and pace but leaves Stamps.hold set for the next sequence number. Sync normally into that number and cue a voice. The cue inherits the aborted jump's held-step metadata, which replay can treat as a clock hold if it reaches that call under a different rate.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts
- size: function
- cause: jump stamp staging survives rollback and frame number reuse
- confidence: likely

## A store failure during seek commit can strand later voices' completion promises
- where: src/engine/history/seek/effects.ts:12 (finish)
- scenario: Seek forward on a paged transport with two mixes. The first has an old completed voice that the seek would page out, and the second has a live finite voice whose done promise is already being awaited. Both moves succeed. If HistoryStore.page throws while the first mix's deferred forget runs, finish skips the second voice's deferred settlement. That voice is already marked finished, so later syncs do not settle its outstanding promise.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/mix/move.ts
- size: design
- cause: fallible paging and promise settlement share a short-circuiting commit queue
- confidence: sure

## A seek that fails during deferred paging leaves clock rebasing unfinished
- where: src/engine/history/seek/seek.ts:434 (seekTo)
- scenario: On a paged transport in 'jump' seek mode, seek past an already completed voice far enough that deferred forget tries to archive it. If HistoryStore.page throws, the seek exits after moving the clock and mixes. It skips the offset update and recording the jump, so a subsequent sync uses the old host offset and later replay lacks the jump that moved the clock.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: fallible finalization sits outside the move rollback and before clock bookkeeping
- confidence: sure

## A gridded mix can forget an owner leap while its frame is still seekable
- where: src/engine/history/seek/leaps.ts:27 (surviving)
- scenario: With a 100 ms grid and 100 ms of history, sync at 99 ms and seek an owner past a pending child's start. Let the next grid cell start the child, then seek the owner forward again at 150 ms. The second leap prunes the first because it was stamped with sampled time 0, below the 50 ms history cutoff, even though frame 99 is retained. Seeking back to frame 99 then restores the child from the owner's advanced clock without restoring its waiting state.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: leap retention compares sampled mix time against exact transport history
- confidence: sure

## A held grid disappears when a forward seek fails before landing
- where: src/engine/history/seek/seek.ts:353 (seekTo)
- scenario: Play ahead with a future taped call, seek back, and set a grid while the call remains ahead. The grid is held over the tape. Seek forward with a span fit that throws during the move, as in test/seek-regressions.test.ts. The failure restores the starting frame and tape position, but dropGrids has already released the held grid, so the mix at that restored position samples on a different grid.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: held grid release precedes the rollback boundary
- confidence: sure

## A deferred seek can mistake a recreated paged frame for the original
- where: src/engine/history/seek/entry.ts:102 (pin)
- scenario: Prepare a paged frame during a paused run, then queue a seek to its number under a debugger hold. Before freeing the hold, seek to an earlier frame and step or sync so that the discarded number is issued again at the same paused mix time. The queued seek accepts the new frame because its number and time match, even if it contains different calls or precedes newer frames at that same time. A discarded frame should fall back to a seek by time, as it does when pin captured a resident frame's identity.
- evidence: read
- severity: low
- fix: src/engine/history/unpage.ts
- size: function
- cause: paged frame pins use time equality as identity
- confidence: likely

## Files read

src/engine/history/seek/effects.ts
src/engine/history/seek/entry.ts
src/engine/history/seek/leaps.ts
src/engine/history/seek/seek.ts

<!-- done: 7 findings, files read: 4 -->
