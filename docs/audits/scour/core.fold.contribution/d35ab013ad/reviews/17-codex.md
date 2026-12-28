## A seek reconstructs steps on frames that never sampled the subject when its batch log is absent
- where: src/engine/fold/contribution.ts:513 (tick)
- scenario: Use the off-lane counter patch and options from the capped-step seek test (10 ms steps, maxDt 20, copies every 200 ms). Probe at 0, then sync every 10 ms through 120 without probing again. Seek to 100 and probe for the first time there. The initial copy is available but no step batch was ever logged. Restoration treats the intervening syncs as subject reads and runs ten steps. A first read at 100 should take only the two steps its cap allows.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: absent log conflates known absence of reads with unavailable history
- confidence: sure

## A capped batch ending in a thrown step is replayed with an earlier start
- where: src/engine/fold/step-batches.ts:24 (noteBatch)
- scenario: With 10 ms steps, maxDt 20, lanes off, and copies every 200 ms, probe a counter at 0. At 100 the capped read runs the 90 ms step and throws before changing state at 100 ms. Catch the exception, probe at 120, then advance and seek back to 120. The original successful steps through 120 were 90, 110 and 120. The log records the partial batch's ending tick as 9, and tick reconstructs a full two-step capped batch ending at 9, inventing an 80 ms step.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: the journal records the last successful tick but loses the actual starting tick
- confidence: sure

## Reconstructed fixed steps use the destination frame's weight for earlier reads
- where: src/engine/fold/contribution.ts:554 (tick)
- scenario: Use an off-lane step patch that adds setting.weight to a counter, with 10 ms steps, maxDt 20 and copies every 200 ms. Give the voice a 100 ms linear fade-in. Probe at 0, 40, 100 and 120, then seek back to 100 and probe. The batch read at 40 originally used weight 0.4 for each of its two steps. Reconstruction runs those two steps with the destination weight of 1, so the restored counter is 4 instead of 2.8.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: replay restores batch boundaries but shares the destination weight across every historical batch
- confidence: sure

## A remap window can make a retarget jump on its first frame
- where: src/engine/fold/contribution.ts:273 (contribution)
- scenario: Probe a stationary x of 20, then cue a full-weight linear keys replacement to x = 100 with from: 'current' and a remap window of [50, 100] on a 100 ms source. The first read captures 20 as its base and immediately evaluates halfway along the source, yielding 60. The retarget should start at the shown value of 20, as specified for remapped retargets in docs/decisions.md.
- evidence: read
- severity: medium
- fix: src/values/motion/patch.ts
- size: design
- cause: the captured base is attached to source phase zero while the first visible read starts inside the source
- confidence: sure

## A handle rebuild erases capped step boundaries needed to seek behind it
- where: src/engine/fold/contribution.ts:53 (rebuild)
- scenario: With lanes off, 10 ms steps, maxDt 20 and taped history copies every 200 ms, probe a counter at 0, 40 and 100 while syncing every 10 ms. The counter at 100 is 4. At 120 seek the voice handle to its start and probe on the next frame, then seek the mix back to 100. The pre-rebuild copy at 0 is restored, but its batch journal is gone. The fallback steps through transport frames where the subject was never read, restoring 10 instead of 4.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts, src/engine/history/seek/seek.ts
- size: design
- cause: capped reads are retained only for the latest origin and rebuild generation
- confidence: sure

## Paging a state copy loses the capped read boundaries needed to advance it
- where: src/engine/fold/step-batches.ts:30 (noteBatch)
- scenario: With a history store, 500 ms of in-memory history, 200 ms between copies, lanes off, 10 ms steps and maxDt 20, sync every 10 ms and probe a counter at 0, 40, 100 and then regularly from 200 onward. Once the copy at 0 has paged out and its batch rows have been pruned, prepare and seek to 100. The restored copy at 0 should advance by the four steps originally taken at the 40 and 100 reads. The batch journal has no coverage of that copy, so the fallback counts unprobed transport frames and reconstructs a different counter.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/history.ts, src/engine/history/seek/seek.ts
- size: design
- cause: capped batch boundaries are pruned from memory without being archived with the state copies they advance
- confidence: likely

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-batches.ts

<!-- done: 6 findings, files read: 2 -->
