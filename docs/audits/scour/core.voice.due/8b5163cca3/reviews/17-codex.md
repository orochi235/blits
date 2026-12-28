## A grid change can leave a voice frozen while its sampled clock is back within its passes
- where: src/engine/voice/due.ts:272 (dueOf)
- scenario: Create a transport and member mix with 100 ms grids, sync at 0, and cue a 50 ms patch with `freeze: 'after'`. Call `t.sync(60)`, write `t.grid = 100` to start the shared grid's cells at 60, and call `t.sync(60)` again to land the grid write. The mix samples 60 and the handle freezes. Set `t.grid = 0` and call `t.sync(60)` again. The member's original grid now samples 0. A full voice visit would return the handle to `live`, but the positive-rate frozen voice has no due entry, so the handle still reports `frozen`.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: function
- cause: the due queue assumes sampling time cannot retreat without requeuing voices
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 1 findings, files read: 2 -->

