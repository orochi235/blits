## Seeking before the first advancing read invents fixed steps on unprobed frames
- where: src/engine/fold/step-batches.ts:164 (batchEnds)
- scenario: With history and a tape, stepMs 10 and maxDt 20, cue a stateful fixed-step patch starting at 0 and probe its subject at 0 to save its initial state. Sync every 10 ms through 100 without probing again, then seek to 80 and probe. No step batch has advanced, so no log exists. Reconstruction falls back to transport frames and runs steps at 10 through 80. The subject had no intervening reads, so the probe at 80 should take just the new capped batch at 70 and 80.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: empty recorded history is indistinguishable from missing batch history
- confidence: sure

## A catch-up read loses its capped substeps once the underlying frame times expire
- where: src/engine/fold/step-batches.ts:23 (noteBatch)
- scenario: Use catchUp: 'frames', stepMs 10, maxDt 20 and tape history with ms 150 and every 200. Probe a counter patch at 0, then at 100 after syncing every 10 ms. The second probe runs ten steps, one per frame, but the batch log records only the final tick at 100. Keep syncing to 250 and seek to 100, still inside history. The snapshot at 0 is the only copy, and there are no retained transport frames strictly between 0 and 100. Reconstruction runs just the two steps allowed by a single batch instead of restoring all ten.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: a log row stores the whole probe's ending tick and loses its internal cap boundaries
- confidence: likely

## The spatial cutoff check can permanently warn from a stale dt
- where: src/engine/fold/weigh.ts:421 (diagnosticWeight)
- scenario: With lanes off, probe a stateless bounded voice's subject every 10 ms through 60 and use a weight that returns 1 only when setting.dt exceeds 15 ms. Move the subject from inside the ball to its diagnostic ring before the eighth frame at 70. The check counts from held.stepped at 50 and sees a positive weight at dt 20, so it warns and disables further checks. An unbounded probe at 70 would count from the actual previous probe at 60, yielding dt 10 and weight 0.
- evidence: read
- severity: low
- size: function
- cause: the diagnostic uses the prior catch-up origin in place of the last confirmed sample
- confidence: sure

## A handle rebuild erases capped reads needed by earlier mix seeks
- where: src/engine/fold/step-batches.ts:16 (noteBatch)
- scenario: With tape history, snapshots every 200 ms, stepMs 10 and maxDt 20, sync every 10 ms and probe a counter patch at 0, 50 and 100. Its state at 100 has four steps. Seek its handle back to 0 at mix time 120 and probe to perform the rebuild, then seek the mix back to 100 and probe. The old snapshot survives but its batch history is gone. The remaining log cannot answer for that rebuild generation, so reconstruction falls back to the transport frames and runs ten steps instead of four.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: a subject's batch log retains only its latest rebuild generation
- confidence: sure

## Files read

src/engine/fold/step-batches.ts
src/engine/fold/weigh.ts

<!-- done: 4 findings, files read: 2 -->
