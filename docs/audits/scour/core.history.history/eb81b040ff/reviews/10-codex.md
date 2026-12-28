## A long pause permanently loses numbered frames even with a history store
- where: src/engine/history/frames.ts:48 (Frames.push)
- scenario: Give a mix a tape, store and 100 ms history, stop it with rate 0, then sync at 60 Hz for two seconds. Save the sequence from an early paused sync. Frames.push splices expired frames from the held run in batches without offering them to the pager. Later pageTransport only sees frames still in the buffer. Even after prepare, a numbered seek or projection cannot reach the saved frame, which should have been paged.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/history/paging.ts
- size: design
- cause: held-frame eviction bypasses paging
- confidence: sure

## Paused input, host and band changes can vanish before their numbered frames are paged
- where: src/engine/history/history.ts:132 (prunePaused)
- scenario: Record a changing input weight or a declared host field on each sync during a long rate-zero pause with inputs and a history store enabled. When the held-frame run ages out, prunePaused splices intermediate values at that time directly from the log, with no store write. Even archiving the removed frames would leave those numbered projections missing the inputs they actually read.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: paused log compaction bypasses paging
- confidence: sure

## Pausing between grid boundaries leaves paused history logs growing
- where: src/engine/history/history.ts:124 (prunePaused)
- scenario: Use a 100 ms grid, sync at 0 and 150, then set rate to zero. On successive host syncs update a handle weight, or touch and probe a patch with changing recorded host fields. The transport expires numbered frames at 150, while the logs are stamped with sampled time 100. Frames.firstAt(100) returns no frame because the host skipped that boundary, so the logs keep growing for the entire pause. The same time lookup in remember prevents pruning the snapshots that every: 0 can collect here.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: expired transport frames looked up by rounded sampling time
- confidence: sure

## Repeated invalidation and reads append unlimited snapshots to one frame
- where: src/engine/history/history.ts:570 (remember)
- scenario: Use the supported history.every: 0 configuration and a stateful patch that reads a declared host field. Change the field, call mix.touch(), and probe the same subject repeatedly while the transport stays on one frame. Touch invalidates the cached delta and each probe appends a snapshot with the same time and sequence. Neither time nor paused-frame pruning advances, and restoration and paging can only select the last snapshot for this subject life and frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: snapshots are appended without checking the frame sequence
- confidence: sure

## A seek keeps rest spells from the discarded future
- where: src/engine/history/history.ts:158 (restedBy)
- scenario: Let a subject rest during a rest fade, then fade the voice back in so that the rest spell is logged. Seek to a frame before the subject rested and branch by reviving the fading voice before it rests. Later project a numbered frame inside the old spell's time range on the new branch. restedBy copied the original spell array into the restored record, and the transport's new frame numbers are higher than the abandoned ones. restedIn can mark the subject as rested even though it never rested on the new branch.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: restore leaves future rest intervals attached
- confidence: sure

## Driver checks miss changes in shared references inside plain output
- where: src/engine/history/history.ts:63 (equal)
- scenario: A checkDriver scene returns { left: point, right: point } in standalone mode and { left: { x: 1 }, right: { x: 1 } } on a shared transport, where point is { x: 1 }. The values are plain data and snapshot preserves their references. The pair-set comparison accepts one source object matching two destination objects, so the check reports the same output even though a consumer changing left.x would observe two different behaviors. Baseline's array-prefix check also uses this comparison and can reuse an entry after its internal sharing changed.
- evidence: read
- severity: low
- fix:
- size: function
- cause: equality allows many-to-many object matches
- confidence: sure

## Handle edits accumulate while a paused host keeps the same numbered frame
- where: src/engine/history/history.ts:104 (noteControls)
- scenario: Use history without a tape, stop syncing a mix while scrubbing as CLAUDE.md recommends, and drag a slider bound to a voice's weight. Each write appends a controls object at the same time and sequence. The log has no bound while the host stays on that frame, although numbered projection can use only the last pre-read controls and a seek can use only the last controls.
- evidence: read
- severity: medium
- fix: src/engine/voice/voice.ts
- size: function
- cause: repeated controls on one frame are never compacted
- confidence: sure

## Files read

src/engine/history/frames.ts
src/engine/history/history.ts
src/engine/history/sorted.ts

<!-- done: 7 findings, files read: 3 -->
