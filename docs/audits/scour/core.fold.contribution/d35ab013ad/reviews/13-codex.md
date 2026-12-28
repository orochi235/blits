## Seeking before a subject has taken any fixed steps invents reads at intervening syncs
- where: src/engine/fold/step-batches.ts:60 (batchEnds)
- scenario: Use the off-lane counter patch from test/engine/history/seek/seek.test.ts with stepMs 10, maxDt 20 and snapshots every 200 ms. Probe once at 0, sync every 10 ms through 120 without reading the subject, then seek to 100 and probe. The initial probe creates a snapshot but no batch log. Reconstruction falls back to the transport frames and runs ten steps. With no intervening reads the probe should run one new capped batch of two steps.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: missing batch log conflates zero reads with unavailable history
- confidence: sure

## A one-second cap drops the sixtieth step on a 60 Hz grid
- where: src/engine/fold/contribution.ts:500 (tick)
- scenario: Set stepMs to 1000 / 60 and maxDt to 1000, then read a step counter after a one-second gap from its initial probe. dueBy recognizes 60 whole ticks, but flooring 1000 / (1000 / 60) gives 59. The counter misses the first tick even though the cap covers the entire one-second gap.
- evidence: read
- severity: low
- size: line
- cause: cap and due count round the same interval differently
- confidence: sure

## The first capped probe after resuming from a seek loses already-played steps
- where: src/engine/fold/contribution.ts:503 (tick)
- scenario: In the capped counter test in test/engine/history/seek/seek.test.ts, seek to 100, skip its immediate probe, then sync to 140 and probe. The restored snapshot has zero steps. Because sampled time no longer equals sentTo, the probe runs only the two new steps. It should reconstruct the two steps played at 100 and then run the two new steps, reaching four as it does if the caller probes immediately after seek.
- evidence: read
- severity: medium
- size: function
- cause: restoring the historical prefix requires a probe at the sought time
- confidence: sure

## Capped history replays steps skipped before a callback threw
- where: src/engine/fold/step-batches.ts:22 (noteBatch)
- scenario: With stepMs 10, maxDt 20 and a snapshot at 0, first probe again at 100. Let the step at 90 increment a counter and the step at 100 throw before changing state. Catch the exception and next probe at 120. Live play has run steps 90, 110 and 120. Seek back to 120 after advancing further. The partial batch ending at tick 9 is replayed as a full two-tick batch, inserting a step at 80 that the original cap skipped.
- evidence: read
- severity: medium
- fix: src/engine/fold/contribution.ts
- size: function
- cause: a batch stores its last completed tick but loses its starting tick
- confidence: sure

## Restoring capped batches uses the destination frame's weight for every historical step
- where: src/engine/fold/contribution.ts:555 (tick)
- scenario: Use a stepped patch that accumulates setting.weight with stepMs 10, maxDt 20, a linear 100 ms fade-in, and snapshots every 200 ms. Probe at 0, 20 and 40 elapsed ms. The first batch adds 0.2 twice and the second adds 0.4 twice. Advance and seek back to 40, then probe. Both reconstructed batches use 0.4, so the state is 1.6 instead of 1.2.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: historical batch boundaries omit their frame-level inputs
- confidence: sure

## A new branch can inherit fixed-step state computed with the discarded branch's weight
- where: src/engine/fold/contribution.ts:437 (ahead)
- scenario: In a taped mix with stepMs 10 and no maxDt, probe a counter patch at 0 and 50. Its step accumulates setting.weight, initially 1. Seek to 0, set the handle weight to 0.5 before probing, and sync back to 50. The seek's saved live state has five ticks and zero sends, so ahead takes it as-is. The counter reads 5 where the five steps of the new branch should sum to 2.5.
- evidence: read
- severity: medium
- size: design
- cause: ahead-state reuse ignores changed step inputs on the new branch
- confidence: likely

## Capped reconstruction omits steps taken while reduced motion was active
- where: src/engine/fold/contribution.ts:247 (contribution)
- scenario: Use stepMs 10, maxDt 20, a live reduce callback and a snapshot interval of 200 ms. Probe a patch that adds 1 for a fixed step or 100 for a reduced-motion step. Probe at 0 and 10 with reduction off, at 20 with reduction on, and at 40 with reduction off. Live state is 103. After advancing and seeking back to 40 with reduction off, reconstruction runs the fixed steps at 10, 30 and 40 and returns 3. The reduced-motion step advanced the tick count but left no batch to replay.
- evidence: read
- severity: medium
- fix: src/engine/fold/step-batches.ts
- size: design
- cause: only fixed-step callbacks are represented in the batch history
- confidence: sure

## Files read

src/engine/fold/contribution.ts
src/engine/fold/step-batches.ts

<!-- done: 7 findings, files read: 2 -->
