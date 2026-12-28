## Rebuilding a voice erases the capped step history needed to seek before the rebuild
- where: src/engine/fold/contribution.ts:53 (rebuild)
- scenario: With lanes off, stepMs 10, maxDt 20 and an infrequent snapshot, probe a stateful subject at 0, 50 and 100 while syncing every 10 ms. At 110, seek the voice with its default rebuild and probe it, then seek the mix back to 100. Rebuilding deletes the prior batch log, so restoring from the old snapshot invents steps for intervening transport frames instead of running ticks 4, 5, 9 and 10, the ticks the sparse probes actually ran.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: one batch log per record across seekable rebuilds
- confidence: sure

## A partially failed capped batch replays ticks that never ran
- where: src/engine/fold/step-batches.ts:22 (noteBatch)
- scenario: With stepMs 10 and maxDt 20, a patch counts completed steps and throws once at timestamp 100 before changing its state. Its first capped read since a snapshot at 0 runs tick 9 and fails on tick 10. The caller catches the error and the read at 150 runs ticks 14 and 15. Seeking to 150 reconstructs the first batch from its recorded end of 9 and runs ticks 8 and 9, adding an extra step to the restored state.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: batch rows omit the first executed tick
- confidence: sure

## A remapped retarget can jump on its first frame
- where: src/engine/fold/contribution.ts:265 (contribution)
- scenario: Probe x at 10, then cue replacement keys to x = 30 with from: 'current' and a remap whose source opens halfway through the patch. The captured x = 10 becomes stop zero, but the first frame samples halfway through the keys so the pose jumps instead of leaving from 10. docs/decisions.md explicitly requires a remapped retarget to leave from the subject's current pose.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: remapped source phase bypasses the captured start
- confidence: sure

## Syncing after a seek before probing drops the capped steps already taken by the seek point
- where: src/engine/fold/contribution.ts:503 (tick)
- scenario: With lanes off, stepMs 10, maxDt 20 and a snapshot at 0, probe a counting patch at 50 and 100. After advancing past 100, seek back to 100 and sync another 50 ms before probing. The first probe starts from the snapshot and runs only ticks 14 and 15, losing the four completed steps at 50 and 100. Probing immediately after the seek before syncing retains those steps.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: function
- cause: historical reconstruction requires the first probe to sample the seek time
- confidence: sure

## Capped batch history grows indefinitely when a sampler keeps throwing
- where: src/engine/fold/step-batches.ts:26 (noteBatch)
- scenario: Run a looping patch with history, stepMs and maxDt, and keep probing it each frame while catching a persistent error from its at callback. Its step succeeds each frame and appends a batch, but the failed at prevents contribution from reaching remember, so there is no new oldest snapshot to advance the log head. The live subject retains all batch rows even as the history window advances.
- evidence: read
- severity: low
- fix: src/engine/fold/contribution.ts
- size: design
- cause: batch pruning relies on snapshots created only after successful sampling
- confidence: sure

## Reconstructed capped batches give earlier steps the seek frame's weight
- where: src/engine/fold/contribution.ts:555 (tick)
- scenario: With stepMs 10 and maxDt 20, use a deterministic weight signal that returns 0 before elapsed 75 and 1 afterward, and a patch that adds setting.weight to its state in each step. Probe at 0, 50 and 100 with only the snapshot at 0. The two steps taken in the 50 ms read add zero in live play. A seek to 100 replays both capped batches with the 100 ms read's weight of 1, so the 50 ms steps now add two.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: restored batches retain step boundaries but lose their frame weight
- confidence: sure

## Paged seeks lose the capped batch boundaries needed to restore sparse probes
- where: src/engine/fold/step-batches.ts:27 (noteBatch)
- scenario: With a history store, stepMs 10 and maxDt 20, sync every 10 ms but probe a counting patch only every 50 ms. After the memory window and its oldest snapshot advance, prepare a paged time between two of the earlier snapshots and seek there. Paging restores the snapshot but the batch boundaries after that snapshot have been pruned from the in-memory log. The fallback uses transport frames or uncapped catch-up, which can run steps the original sparse probes skipped.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/history.ts, src/engine/history/seek/seek.ts, src/types/history.ts
- size: design
- cause: capped batch history is pruned without paging
- confidence: likely

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-batches.ts

<!-- done: 7 findings, files read: 2 -->
