## A handle rebuild discards the capped read history a later mix seek still needs
- where: src/engine/fold/step-batches.ts:13 (noteBatch), src/engine/fold/step-batches.ts:151 (batchEnds)
- scenario: Use a 10 ms fixed step, maxDt 20 ms, snapshots every 200 ms, and sync every 10 ms. Probe a step-counting subject at 0, 100 and 120 ms, so it has taken four steps at 120. At 150 ms, rebuild the voice by seeking its handle and probe it. Seek the mix back to 120 and probe again. The snapshot at 0 is still available, but the old batch log was deleted on rebuild and the replacement only describes the rebuilt run. Replay falls back to treating the intervening syncs as reads and runs twelve steps.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts, src/engine/history/seek/seek.ts
- size: design
- cause: one batch log per record across multiple snapshot generations
- confidence: sure

## A failed capped read replays steps that never ran
- where: src/engine/fold/step-batches.ts:13 (noteBatch)
- scenario: With a 10 ms fixed step and maxDt 20 ms, snapshot a step-counting patch at 0 and next probe at 100. Its 90 ms step succeeds and its 100 ms step throws before changing state. The host catches the error and continues to 120, where the 110 and 120 ms steps succeed. After advancing and seeking back to 120, replay treats the recorded end at 90 as a full capped batch and inserts an 80 ms step that play skipped. The restored count is four instead of three.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: recorded batch end loses the first tick of a partially completed batch
- confidence: sure

## Capped catch-up loses the missed-frame batches when the frames expire
- where: src/engine/fold/step-batches.ts:13 (noteBatch)
- scenario: Use catchUp 'frames', stepMs 10, maxDt 20, history.ms 100 and history.every 450. Sync every 50 ms and probe a step counter at 0, 100 and 200. Each of the two later reads runs four steps, two per frame. Advance to 300, then seek to 200 and probe. The snapshot at 0 still seeds the seek, but the early transport frames have expired and the log contains only the final tick of each probe. Replay cannot recover all four original capped batches and returns fewer than eight steps.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: design
- cause: a read records one endpoint even when it ran several capped batches
- confidence: sure

## An unread fresh voice gives its weight signal an elapsed gap it never steps
- where: src/engine/fold/weigh.ts:380 (weightAhead), src/engine/fold/weigh.ts:421 (diagnosticWeight)
- scenario: Cue a function patch with a step callback, no state initializer, catchUp 'fresh', and a weight signal that returns 1 when setting.dt is positive and 0 otherwise. Let the mix advance 100 ms before meeting the subject. Read the handle at explicit voice time 0 using a patch whose output exposes setting.weight. The isolated weight sees a 100 ms gap and returns 1. A real first probe in that frame starts the record's step clock at the current frame and gives the signal dt 0. The cutoff checker makes the same mistake when it checks an unread subject.
- evidence: read
- severity: medium
- fix: src/engine/voice/records/held.ts
- size: function
- cause: isolated reads use the voice origin in place of the first-read step clock
- confidence: sure

## The bound checker measures a stateless signal's gap from the penultimate read
- where: src/engine/fold/weigh.ts:421 (diagnosticWeight)
- scenario: Use lanes false and a stateless patch with a custom within finder and a signal that returns 1 only for dt above 20 ms. Probe a subject in the finder on successive 16 ms frames, then omit it on the eighth diagnostic frame. The last real probe left held.stepped at the read before it and held.probed at the read itself. The diagnostic computes 32 ms and warns that the finder clipped a positive signal, although the general fold would advance held.stepped to the last read before asking the signal and get 16 ms, for zero weight.
- evidence: read
- severity: low
- fix: —
- size: line
- cause: diagnostic uses the stored step clock before the stateless prime would advance it
- confidence: sure

## Files read

src/engine/fold/step-batches.ts
src/engine/fold/weigh.ts

<!-- done: 5 findings, files read: 2 -->
