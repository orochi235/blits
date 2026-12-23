## A watcher that syncs a paused mix loses the new frame's reads
- where: src/engine/mix/debug/tap.ts:289 (recordFrame)
- scenario: Hold a taped mix at rate 0 until it is idle. In a watch callback, sync it at the next host timestamp and probe a subject for that frame. The idle hold reuses the history sequence number, so the delivery guard mistakes the new probe for a read in the frame being delivered and discards it. A subsequent sync should deliver the new frame's probe.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/frame.ts
- size: design
- cause: delivery identity uses history sequence instead of host frame
- confidence: sure

## A sync leaves behind the frame begun by a reentrant watcher
- where: src/engine/mix/debug/tap.ts:47 (fit)
- scenario: After a probe at host time 100, call sync(120). In the watcher for frame 100, call sync(110) and probe again. The outer sync then advances to 120 without delivering the pending frame from 110, because its only flush already visited this mix. Without another probe, the watcher hears about 110 only at a third sync. The watch contract delivers it when the frame at 120 begins.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame delivery can begin another frame during a single-pass flush
- confidence: sure

## A shared mix forgets its early subjects before its own first sample
- where: src/engine/mix/debug/early-reads.ts:32 (forgetEarly)
- scenario: Create A and B in that order on one transport. Before its first sync, pull subject "card" from B and confirm that B's entry knows it. Have B's reduce callback read its entry's knows("card") on the first sync. A's first move deletes B's early reads, so B's callback sees false while B still stands at its unsampled state. If B's callback throws, the mismatch survives the failed sync. B should retain its early reads until its own first sample.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: line
- cause: first-sample cleanup clears every transport member at once
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 3 findings, files read: 4 -->
