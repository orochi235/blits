## Aliased output columns lose the samples needed for a first retarget
- where: src/engine/lanes/pull/pull.ts:204 (pullBatch)
- scenario: Pull a moving subject's x and y into the same Float64Array, then pull again on the next frame and cue a retarget from 'current'. The fold visits both values and writes the requested row-major output, but the overlap check skips the trail and default keep skips the scratch pose. The retarget cannot recover the measured start and speed that it gets from the same two pulls into separate arrays.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: function
- cause: overlap prevents recording even upstream of aliased writes
- confidence: sure

## Completing an outer pull makes an older row beat a newer nested read
- where: src/engine/lanes/pull/pull.ts:204 (pullBatch)
- scenario: Adapt the weight-change example in test/engine/lanes/pull/batch-edges.test.ts. Pull [a, b] with lanes off, so a first reads x = 2. While reading b, its patch changes a's weight to 0.75 and pulls [a] into a separate buffer, reading x = 6. This read is eligible for the trail because a's outer read has finished. Recording the outer batch after the nested call makes x = 2 win at the next retarget from 'current', although x = 6 is the latest read of a.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: batch completion order substitutes for per-subject read order
- confidence: likely

## Distinct batches at a paused mix time accumulate without a bound
- where: src/engine/lanes/pull/trail.ts:79 (Trail.record)
- scenario: At rate zero, keep pulling a visible set of subjects whose membership or sort order changes as the host scrolls or edits a scene. Each distinct ordered list and column set adds a full copy of the rows and columns at the same mix time, even when the same subject and channel values have all been superseded. Resuming time or cueing a first retarget is unnecessary for a paused host, so these copies can accumulate indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: coalescing only exact batch matches within a frame
- confidence: sure

## Drop retains objects in the pull trail, including objects it never sampled
- where: src/engine/lanes/pull/trail.ts:148 (Trail.forget)
- scenario: Pull a visible object once, then stop pulling and drop that object. Its old batch list keeps a strong reference. While the mix continues to use probe, drop newly discarded objects too. Each unindexed pull retains those objects in its forgotten set even if they were never pulled. Syncing alone never rotates the trail, so the dropped objects remain reachable and the sets can grow indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: strong tombstones and retained original batch lists
- confidence: sure

## Pull history turns an absent zero-width channel into a present empty vector
- where: src/engine/lanes/pull/sample.ts:8 (valueAt)
- scenario: Pull an optional p using vec(0, last<number>()) before any voice writes p, alongside a scalar column as in test/engine/lanes/pull/history.test.ts. The folded pose omits p and the output occupies zero numbers. Trail reconstruction unconditionally inserts p = [], although probes preserve the distinction between a missing p and an actual empty vector. A retarget base can therefore acquire an empty vector from a sample that had no value.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/trail.ts
- size: design
- cause: zero-width numeric payload carries no presence bit
- confidence: sure

## Files read

src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/trail.ts

<!-- done: 5 findings, files read: 4 -->
