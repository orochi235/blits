## A held step blocks otherwise valid history-free projections
- where: src/engine/mix/debug/hold.ts:139 (stepBy)
- scenario: Sync an untaped mix at 0 with a long stateless voice, then step a hold to 100 while the voice remains active. A projection at 50 now throws that a mix changed at 100. Advancing to 100 by sync alone with the same voice leaves that projection available.
- evidence: read
- severity: medium
- size: line
- cause: step's wake uses the settling form of stir
- confidence: sure

## Queued host callbacks see a held deadline while the hold is being freed
- where: src/engine/mix/debug/hold.ts:248 (free)
- scenario: On a taped shared clock with an active gridded mix, take a hold at rate 0, queue a seek, and register an onSeek listener that queries the clock's next deadline. During free the queued seek runs and the listener gets Infinity for the next grid boundary, even though the host clock has been released and will reach that boundary. A nested sync in the same listener already uses the free clock.
- evidence: read
- severity: medium
- fix: src/engine/time/grid-set.ts
- size: function
- cause: deadline queries still use the inactive held clock during queue replay
- confidence: sure

## Sibling syncs reopen watched frames for a dropped mix
- where: src/engine/mix/debug/tap.ts:312 (recordFrame)
- scenario: Watch one mix on a shared transport, drop it, and let its last pending frame deliver. Keep probing the dropped mix for its stopped pose while the host syncs a sibling. The watcher keeps receiving new records with the dropped mix's same frozen frame number and timestamp. Its last frame should stay closed until a seek puts the mix back on the transport.
- evidence: read
- severity: low
- size: function
- cause: frame ownership follows the former transport's visit after detachment
- confidence: sure

## Files read

src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts

<!-- done: 3 findings, files read: 2 -->
