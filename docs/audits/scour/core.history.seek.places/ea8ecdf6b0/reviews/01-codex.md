## Expiring paused frames loses placements needed by earlier retained frames
- where: src/engine/history/seek/places.ts:464 (Places.prune)
- scenario: With a 50 ms history and tape, plot 'a' at the origin, sync through mix times 110 and 130, then hold rate at zero at 130. Drop 'a' and place 'b' during the hold, then keep syncing until the frames that made those calls expire. The frame at 110 is still in the mix-time window. The paused cutoff frees 'a' and discards the record that would undo 'b', so a seek to 110 leaves 'a' absent and 'b' placed. It should restore 'a' and hide 'b' at that retained frame.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/time/transport/transport.ts
- size: design
- cause: oldest frame at the paused time used as a global rewind cutoff
- confidence: sure

## Files read

src/engine/history/seek/places.ts

<!-- done: 1 findings, files read: 1 -->
