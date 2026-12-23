## Projecting a replayed placement can assign two subjects the same plot index
- where: src/engine/history/seek/places.ts:188 (withPlace)
- scenario: Record a placement of A at index 0, then replace the plot with B at index 0 at the center of an around signal. Seek back before the recorded placement and project forward across it. The projected placement maps A to 0 and leaves B there, so A reads B's position. An actual forward seek across the same event detects the occupied index in replayPlace and allocates a different one.
- evidence: read
- severity: medium
- size: design
- cause: projection skips the replay allocator's occupancy check
- confidence: sure

## Consecutive deletions can resurrect a key in the earlier Along copy
- where: src/engine/history/seek/store.ts:172 (Along.delete)
- scenario: Use the forward-copy maker from the Along tests, which derives a missing record from the previous copy. Read 'a' at copy 0, then delete it at copies 1 and 2. Reading copy 1 now calls its maker with known false and reconstructs the record from copy 0. Copy 1 should still report its explicit deletion.
- evidence: read
- severity: medium
- size: function
- cause: advancing a tombstone overwrites the earlier deletion without recording it
- confidence: sure

## Repeated clears accumulate in a Masked view
- where: src/engine/history/seek/masked.ts:60 (Masked.clear)
- scenario: Reuse the same Masked view as in the clear test, setting a key and clearing on each iteration. Even though the view and key count stay fixed, every clear adds another record and each lookup scans them all. Only the latest clear of that view can affect a lookup.
- evidence: read
- severity: low
- size: function
- cause: superseded clears are kept in an append-only array
- confidence: sure

## A projection can read spare plot coordinates for an appended replay index
- where: src/engine/history/seek/places.ts:187 (withPlace)
- scenario: Record A at index 1 after plotting one subject, then replace the plot with one subject and a buffer with an unused second coordinate pair at the origin. Seek back and project across A's recorded placement. The projected lookup exposes that pair to around because the index fits the buffer. A forward seek instead marks the appended index unpositioned, so the same signal gives A zero weight.
- evidence: read
- severity: medium
- size: function
- cause: the projection overlays the index without initializing its position status
- confidence: sure

## A coarse sampling grid can expire a placement or drop while its frame is still readable
- where: src/engine/history/seek/places.ts:265 (prune)
- scenario: Use a 100 ms sampling grid and 50 ms of history. Probe a plotted subject in a transport frame at 70 ms and drop it at 90 ms while the mix still samples at 0 ms. By transport time 105 ms the history cutoff is 55 ms, so the drop's recorded sample time of 0 makes prune release its index. Projecting the retained 70 ms frame can no longer recover that index. A placement during the same grid bucket can likewise lose its undo record early.
- evidence: read
- severity: medium
- fix: src/engine/mix/plot.ts, src/engine/voice/drop.ts, src/engine/mix/move.ts
- size: function
- cause: placement history is stamped with sampled mix time and expired against transport time
- confidence: likely

## Deep chains of branched Masked views can overflow the lookup stack
- where: src/engine/history/seek/masked.ts:32 (Masked.constructor)
- scenario: Repeat the branch operation from the Masked tests by making two views from the current parent and continuing with the second. A lookup of an unchanged key recurses through every branch to the original store. At the depth exercised by the linear-chain test, this throws a stack overflow instead of returning the underlying value.
- evidence: read
- severity: low
- size: design
- cause: branching starts a new line whose fallback recursively reads the older line
- confidence: sure

## Files read

src/engine/history/seek/masked.ts
src/engine/history/seek/places.ts
src/engine/history/seek/store.ts

<!-- done: 6 findings, files read: 3 -->
