## A failed forward seek permanently promotes a trace reservation
- where: src/engine/voice/stagger/staggers.ts:459 (save)
- scenario: With history enabled, trace an unmet subject to reserve delay 20. During a forward seek, a velocity handoff adopts that answer through `delayAhead(..., true)`, then a later patch or reducer throws. The rollback restores the reservation map but its entry is still promoted. The answer survives past the history window and can be used at the subject's eventual first probe, where an unadopted trace answer would have expired and the stagger callback would have been asked again.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: rollback shares mutable reservation entries
- confidence: sure

## Stagger journals grow without bound while a mix stays paused
- where: src/engine/voice/stagger/ledger.ts:71 (pruneStaggers)
- scenario: With a finite history window, sync at 0 and 20, pause at mix time 20, then keep syncing at increasing host times. Repeatedly drop and probe a subject on the same long-lived voice with an unnamed stagger. The frame at 0 remains the oldest frame, while `Frames.push` sheds old frames from inside the paused run. Both the journal's time cutoff and its oldest sequence stay fixed, so all the meetings and leavings at 20 accumulate after their frames have been shed. The journal should let go of entries whose frames history has discarded.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design
- cause: pruning assumes retained frame sequences are contiguous
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts

<!-- done: 2 findings, files read: 4 -->
