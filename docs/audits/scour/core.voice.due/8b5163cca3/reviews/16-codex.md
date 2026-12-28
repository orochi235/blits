## The due queue can miss the grid frame where a voice reaches its end
- where: src/engine/voice/due.ts:279 (dueOf)
- scenario: Start a finite voice at mix time 0 with rate 0.1 and patch duration `384 * 0.1` on a 16 ms grid. Its elapsed time at the 384 ms sample is exactly the stored duration, so `visitOne` would end it there. Dividing that duration by 0.1 puts the heap deadline at 384.00000000000006, so `popDue` skips the voice throughout the 384 ms cell and first visits it at 400 ms. An end fade or completion is visibly delayed by a whole grid cell.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: inverse clock rounding makes the heap deadline later than the forward clock's completion test
- confidence: sure

## A drained heap keeps its old stale-entry limit
- where: src/engine/voice/due.ts:101 (DueQueue.pop)
- scenario: Open a large batch of finite voices, then sync past all their ends together. Popping the whole batch leaves the heap empty before the voices retire, so they contribute zero retired heap entries and `pruneRetired` leaves the old limit in force. Repeatedly seeking or changing the rate of a single new long-running voice can then accumulate stale future deadlines up to the previous batch's limit, even across frames that do not reach those deadlines. The pruning threshold should follow the remaining queue rather than a batch that has already left.
- evidence: read
- severity: low
- fix:
- size: function
- cause: draining the heap does not lower the pruning threshold
- confidence: sure

## A paused voice frozen at its end stays on the every-frame queue
- where: src/engine/voice/due.ts:270 (dueOf)
- scenario: Let a finite voice with `freeze: 'after'` pass its end, then set its handle's rate to 0. While a separate voice keeps the mix advancing, every sync revisits and refiles the frozen voice. Its elapsed time stays past the end and it cannot become live until a handle or stagger change schedules it again. With no other deadlines it should have no queue entry.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the frozen-end check treats a stationary clock like a reversing clock
- confidence: sure

## Files read

src/engine/voice/due.ts
src/engine/voice/ref.ts

<!-- done: 3 findings, files read: 2 -->
