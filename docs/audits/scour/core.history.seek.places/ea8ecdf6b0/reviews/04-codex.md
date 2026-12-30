## Pruning paused placements ignores the frame a numeric seek can still land on
- where: src/engine/history/seek/places.ts:146 (firstInReach)
- scenario: With a 25 ms tape, plot A, sync at 0 and 440, then reach 475 and pause. In subsequent frames at 475, drop A and place B. Keep syncing while paused until the early frames at 475 expire. History retains 440 as the anchor for numeric seeks between the cutoff at 450 and the pause at 475. Pruning starts after 440 anyway, so a seek to 460 can neither restore A nor remove B.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: time cutoff excludes the retained anchor frame
- confidence: sure

## A failed forward seek can permanently discard a subject from the frame it restores
- where: src/engine/history/seek/places.ts:483 (prune)
- scenario: With a long taped history, plot A, record a drop of A at 10 and a place of B at 100, and play to 120. Seek back to 0, shorten history to 50 ms, and seek forward to 120 with a reduce callback that throws on the final move after the placement has replayed. The replayed place prunes the drop of A at 10 using the tentative cutoff of 50 and frees A's index. The failed seek restores the clock and tape to 0, but Places.back has no parked drop left to undo, so A stays missing from the restored frame.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: irreversible placement pruning during tentative replay
- confidence: sure

## A watched seek can mistake a replacement for the paged frame it pinned
- where: src/engine/history/seek/entry.ts:99 (pin)
- scenario: Prepare a store page containing a numbered frame at time T that is absent from memory and an earlier frame. Seek to the paged frame while a pending watcher first seeks to the earlier frame, cutting the target, then advances to T and creates a new paused run there. If the run reuses the target's frame number and has another frame at T after it, the outer seek goes to the replacement frame because its number and time match. It should fall back to a numeric seek to T, which uses the last frame at T.
- evidence: read
- severity: low
- fix:
- size: function
- cause: paged frame identity reduced to number and time
- confidence: sure

## Files read

src/engine/history/seek/entry.ts
src/engine/history/seek/places.ts

<!-- done: 3 findings, files read: 2 -->
