## Paging can overwrite a subject's earlier archived leaving from the same frame
- where: src/engine/history/leave-expiry.ts:33 (watchLeavings)
- scenario: On a stored mix held at rate zero, drop a subject that has been playing since before the pause, early in a frame, then probe it to bring it back, and drop it again after that first read in the same frame. When paused frame eviction removes that frame and the second life's entire span, the second leaving pages while the first stays available for reads on retained pre-pause frames. Once the first also expires, its page replaces the second under the same voice, subject, stream, and frame key. A strict numbered projection of that frame then gets the wrong leaving or misses it altogether. The archive should retain both lives.
- evidence: read
- severity: medium
- fix: src/engine/history/page-records.ts
- size: design
- cause: leaving lives are grouped only within one expiry batch
- confidence: likely

## A reused shared buffer can overwrite earlier packed patch state
- where: src/engine/history/pack.ts:134 (packHeld)
- scenario: A stateful patch packs its numeric counter by writing it to a reusable SharedArrayBuffer and returns the buffer. When two subjects with different counters page together, packing the second overwrites the bytes in the first packed record. Even a store that structured-clones each record retains the shared backing memory, so later packs can change archived counters too. Restoring a record should give the value captured when it paged.
- evidence: read
- severity: low
- fix: src/engine/history/pack.ts
- size: line
- cause: clone preserves shared backing memory
- confidence: sure

## Time-based preparation can supply the wrong checkpoint for a numbered paused-frame read
- where: src/engine/history/unpage.ts:89 (covering)
- scenario: A bounded store implements the documented latest-row-per-stream rule. A stateful subject has a checkpoint at time 90. The mix holds time 100 at rate zero and keeps its next checkpoint later in the pause than the numbered frame the caller wants to project. After all these frames page out, prepare(100) loads the requested frame because it shares the timestamp, but the newer checkpoint at 100 is the store's only snapshot for that subject. coverFrame accepts the numbered read, and recall rejects the snapshot by frame number and starts from fresh state. A numbered preparation would have loaded the checkpoint at 90. The numbered read should require sufficient preparation or restore the checkpoint it needs.
- evidence: read
- severity: medium
- fix: src/engine/history/paging.ts
- size: design
- cause: a time bound substitutes for a frame bound during coverage validation
- confidence: sure

## An evicted frame inside a paused run is reported as unheld instead of requiring preparation
- where: src/engine/history/unpage.ts:138 (preparedFrame)
- scenario: Sync a stored mix at two different times, pause at the second time, and keep syncing long enough for a batch of paused frames to page out. The earlier time's frame remains in memory. Seek or project one of the paged frame numbers before preparing it. The frame is newer than memory's first frame, so preparedFrame returns undefined and the caller gets the generic unheld error even though prepare({ frame }) can retrieve it. The store API promises HistoryMiss for a read that needs preparation.
- evidence: read
- severity: medium
- fix: src/engine/history/unpage.ts
- size: function
- cause: missing-frame classification checks only the retired prefix
- confidence: sure

## Files read
src/engine/history/leave-expiry.ts
src/engine/history/pack.ts
src/engine/history/unpage-voice.ts
src/engine/history/unpage.ts
<!-- done: 4 findings, files read: 4 -->
