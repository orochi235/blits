## Seeking before a subject's first advancing read invents a batch on every transport frame
- where: src/engine/fold/step-batches.ts:158 (batchEnds)
- scenario: Use the fixed-step counter pattern in test/engine/history/seek/seek.test.ts with stepMs 10 and maxDt 20. Probe at 0 to keep the initial state, sync every 10 ms through 120 without probing again, seek to 100 and probe. No call has advanced the subject, so no batch log was created. Restoration treats the absent log as missing history and runs the steps at 10 through 100, instead of taking just the new capped batch at 90 and 100.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: complete empty history is indistinguishable from missing history
- confidence: sure

## A thrown capped step makes a later seek replay ticks that the cap skipped
- where: src/engine/fold/step-batches.ts:21 (noteBatch)
- scenario: Use a fixed-step patch with 10 ms steps and maxDt 20, a snapshot at 0, and a step callback that throws at 100 while an external resource is unavailable. Probe at 100, catch the error after tick 90 succeeds, and continue without retrying that frame. Seek to 150 after the resource recovers. The saved batch ends at tick 9, so reconstruction starts it at tick 8 and runs both 80 and 90. The original cap skipped 80 and only 90 succeeded.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/pack.ts
- size: design
- cause: recorded end tick cannot identify the start of a partial capped batch
- confidence: sure

## Rebuilding a voice erases the capped batches needed to seek back before the rebuild
- where: src/engine/fold/step-batches.ts:15 (noteBatch)
- scenario: Keep a snapshot at 0 with a long snapshot interval, stepMs 10 and maxDt 20. Sync every 10 ms and probe the subject only at 100 and 200, so its counter is 4 at 200. After 200, call the handle's default rebuilding seek and probe it, then seek the whole mix back to 200. The snapshot from 0 survives. Its batch history was deleted by the rebuild, and the batch slot can only hold the new origin and rebuild generation. Restoration falls back to stepping on every transport frame and reconstructs 20 steps instead of 4.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/pack.ts
- size: design
- cause: capped batches retain one rebuild generation while snapshots retain several
- confidence: sure

## The within diagnostic uses the wrong first-read dt for fresh catch-up
- where: src/engine/fold/weigh.ts:421 (diagnosticWeight)
- scenario: Extend the cutoff diagnostic test in test/engine/mix/signals/bound.test.ts with a stepped patch, catchUp 'fresh', stepMs 10 and a weight signal returning 1 only when setting.dt exceeds 10. Put a never-probed subject in the ball's diagnostic ring and probe an inside subject across eight frames so the check runs at 80 ms. The diagnostic supplies dt 80 and warns that the bound cuts off positive weight. A real first read at 80 ms would start on the 80 ms tick and give the signal dt 0.
- evidence: read
- severity: low
- fix: src/engine/voice/records/held.ts
- size: function
- cause: diagnostic clock skips fresh catch-up placement
- confidence: sure

## Files read

src/engine/fold/step-batches.ts
src/engine/fold/weigh.ts

<!-- done: 4 findings, files read: 2 -->
