## Pulls into overlapping column views lose the poses needed by the first retarget
- where: src/engine/lanes/pull/pull.ts:204 (pullBatch)
- scenario: Pull two numeric channels into overlapping views of one Float64Array for two frames before cueing the first `from: 'current'` voice. With the default pose-retention options, the general path computes both channels but `keep` discards its scratch pose and the batch skips the trail. The retarget loses the displayed starting sample and its measured speed, whereas the same reads into separate views supply both. The folded values are still available before writing the overlapping destinations.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: output aliasing disables both sample capture paths
- confidence: sure

## A paused mix accumulates a full trail entry for each distinct pull list
- where: src/engine/lanes/pull/trail.ts:79 (Trail.record)
- scenario: Pause a viewer at rate zero before any current-pose retarget, then range over the scene by pulling each changing visible subset. Every change to the ordered subjects or column order adds a retained copy of the list and columns, even if the same subjects and channels have already been sampled at this time. As long as the clock stays paused, memory grows with distinct batch shapes instead of the subjects and channels whose latest samples are needed.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: same-time deduplication uses the entire ordered batch
- confidence: sure

## Dropping a subject retains it in trail batches that never read it
- where: src/engine/lanes/pull/trail.ts:158 (Trail.forget)
- scenario: Pull a persistent background subject, then repeatedly remove temporary objects with `mix.drop` while the clock is paused. Every unindexed trail batch adds each dropped object to its strong `forgotten` set regardless of whether the batch ever read the object. With no retarget or advancing sample time, these otherwise released objects accumulate indefinitely.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: function
- cause: unindexed tombstones retain unrelated objects strongly
- confidence: sure

## A missing rest-less zero-width vector comes back from the pull trail as an empty vector
- where: src/engine/lanes/pull/sample.ts:8 (valueAt)
- scenario: Use an optional `p?: []` with `vec(0, last<number>())`, and pull `p` before any voice contributes it. The absent value writes zero cells, exactly as an actual `[]` contribution would. The trail reconstructs both as `[]`, so a first current-pose retarget sees a present starting value where a probe would have preserved absence. This is the rest-less counterpart of the zero-width pulled vector exercised in test/engine/lanes/pull/history.test.ts.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/trail.ts, src/engine/lanes/pull/sample.ts
- size: design
- cause: zero-width columns have no presence marker
- confidence: sure

## Dropping the last pulled batch leaves its subjects strongly reachable
- where: src/engine/lanes/pull/pull.ts:155 (pullBatch)
- scenario: Pull a group of object subjects, drop them all when its view unmounts, and leave the mix running for another view that uses `probe`. The last-pull cache still holds the subjects and chain heads. Trail.forget also leaves subject references in the recorded lists, even when it removes their index entries. Syncing and probing cannot release these references, so closing a large view leaves its subject objects alive until a subsequent pull replaces the cache and the trail rolls over, or a seek clears them.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/engine/lanes/pull/trail.ts, src/engine/voice/drop.ts
- size: design
- cause: drop invalidates cached samples without removing strong references
- confidence: sure

## Files read

src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/trail.ts
<!-- done: 5 findings, files read: 4 -->
