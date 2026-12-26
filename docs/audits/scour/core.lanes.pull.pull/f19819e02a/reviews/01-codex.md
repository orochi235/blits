## Distinct pull batches accumulate indefinitely at a paused mix time
- where: src/engine/lanes/pull/trail.ts:107 (Trail.record)
- scenario: Pause a mix before its first retarget from `'current'` and repeatedly pull a changing viewport, or alternate the row order of a large fixed subject set. Every distinct ordered batch at that mix time retains its whole list and column buffers, although retargeting only needs the latest value per subject and channel at that time. Dropping departed subjects calls `forget`, which removes lookup entries but leaves their lists and buffers in the frame. Memory can keep growing while the mix remains paused.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: frame storage keyed by complete batch identity
- confidence: sure

## Dropped objects stay strongly referenced by old pull rows
- where: src/engine/lanes/pull/trail.ts:178 (Trail.forget)
- scenario: Pull a large list of object subjects, drop it, and pull a replacement list at the next sample time. Stop the clock there. The old frame's `p.list` still holds every dropped object, even once `p.index` exists and its entries have been deleted. The last-pull cache now holds the replacement list, but the trail keeps the old objects until another sampled frame displaces it or a retarget settles the trail.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: function
- cause: lookup deletion leaves owning list entries intact
- confidence: sure

## A later throwing row erases the retarget sample for rows already delivered
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: On a default mix without `retargets`, pull A successfully at time 0. At time 16 pull [A, B], where A writes its changed x and a patch on B throws. Catch the error and cue the first `from: 'current'` voice on A. A's x at 16 is already in the host's output, but the trail records only after `readAll` returns normally. The retarget takes A's x from time 0 and also loses the interval for its departure speed.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: function
- cause: trail commit ignores the delivered prefix on error
- confidence: sure

## Files read

src/engine/lanes/pull/early.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 3 findings, files read: 3 -->
