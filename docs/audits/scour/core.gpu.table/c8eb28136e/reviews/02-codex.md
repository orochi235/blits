## Resuming a GPU fold after rewind can replace a newer clock with an older CPU record
- where: src/gpu/reads.ts:297 (Reads.resume)
- scenario: With history enabled, CPU-probe a subject early, then read it exclusively through the GPU for several later frames with a weight based on setting.dt. Seek back to a time between those later frames. Reads.back clamps the GPU step to the seek time and clears its probe timestamp. On the next GPU read, resume treats the cleared probe timestamp as a reason to copy the old CPU record even when that record also has a cleared probe timestamp. The weight counts from the old CPU step instead of the step restored by Reads.back.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts
- size: function
- cause: an unread timestamp is treated as proof the CPU record is newer
- confidence: sure

## Drop snapshots accumulate in memory when history is paged
- where: src/gpu/reads.ts:257 (Reads.read)
- scenario: Keep a looping shader voice with a per-subject weight and a fixed registered list. With history.store enabled, periodically drop a registered subject and fold it again, as in the drop-and-refold sequence in test/gpu/signals.gpu.ts. Every cycle adds a snapshot. The paging path disables pruning and never hands those snapshots to the store, so the live mix retains every cycle in memory even as the corresponding frames are paged out.
- evidence: read
- severity: medium
- fix: src/gpu/reads.ts, src/engine/history/pack.ts
- size: design
- cause: drop history is retained in a GPU side table outside paging
- confidence: sure

## Files read

src/gpu/reads.ts
src/gpu/row-clock.ts
src/gpu/table.ts
src/gpu/weight.ts

<!-- done: 2 findings, files read: 4 -->
