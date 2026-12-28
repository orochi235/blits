## The due heap keeps peak-sized buffers after the mix returns to a small workload
- where: src/engine/voice/due.ts:133 (DueQueue.clear)
- scenario: A long-lived mix temporarily queues a large batch of finite voices, then lets them all finish or seeks back before the batch was cued. The heap drops its entries, but both Float64Array buffers retain the full peak capacity for the lifetime of the mix. Even clearing the queue during seek leaves that allocation in place.
- evidence: read
- severity: low
- fix:
- size: function
- cause: heap buffers only grow
- confidence: sure

## A large every-frame batch raises the stale-entry budget for an unrelated timed voice
- where: src/engine/voice/due.ts:33 (DueQueue.push, DueQueue.pruneEvery)
- scenario: Cue a large batch of owned voices so the every-frame list crosses its pruning threshold, then let the owner and its children finish. Keep one unrelated voice scheduled to start much later and repeatedly fade it at a future time and rise to cancel that fade. The timed heap keeps the superseded entries until it reaches the threshold inherited from the owned batch, even though it only has one current entry. Taking or pruning the every-frame batch does not lower the threshold.
- evidence: read
- severity: low
- fix:
- size: design
- cause: both queues share one pruning threshold
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 2 findings, files read: 2 -->
