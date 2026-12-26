## A held mix accumulates one trail entry for every distinct batch layout
- where: src/engine/lanes/pull/trail.ts:104 (Trail.record)
- scenario: Hold a mix at rate 0 and keep rendering a roster that changes order or membership, pulling x on each draw. Each distinct ordered roster allocates another full list and column copy for the same timestamp. Even dropping subjects leaves those entries in the frame. Only the latest value per subject and channel is needed, but the trail grows with the number of distinct calls at that timestamp.
- evidence: read
- severity: medium
- fix: 
- size: design
- cause: same-time samples retained by exact batch identity
- confidence: sure

## Dropping a subject leaves the trail holding its object strongly
- where: src/engine/lanes/pull/trail.ts:178 (Trail.forget)
- scenario: Pull a live roster of objects, drop one, and pull the remaining roster at the same paused mix time. The last-pull caches now contain only the remaining objects, but the earlier trail entry still holds the dropped object in its list. The forgotten set or index deletion hides its sample without releasing the reference. The object should be collectible after the host lets it go.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: logical deletion leaves the original row reference
- confidence: sure

## An outer pull can replace a newer nested sample with an older row
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: Extend the host-weight case in test/engine/lanes/pull/batch-edges.test.ts. Pull [a, b] with a weight of 0.25 for a, then have b's patch set that weight to 0.75 and pull [a] into a separate array. The outer a row is 2 and the later nested a row is 6. a is no longer being read when b asks for it, so the nested sample qualifies for the trail. The outer call records its whole batch after the nested call, giving 2 precedence for a subsequent retarget from current. The most recent read of a was 6.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: sample order assigned at batch completion
- confidence: sure

## A failed multi-row pull changes retarget history only when pose retention is enabled
- where: src/engine/lanes/pull/pull.ts:414 (readAll)
- scenario: Extend the failed-pull retarget case in test/engine/lanes/pull/history.test.ts to pull [a, b], where a returns a valid scalar and b throws from its patch at the second sample time. After catching the error, cue from current for a. With retargets enabled, a's new pose was saved before the throw. With the option disabled, the exception skips Trail.record and the last successful batch still supplies a's older pose. The probe-retention option should not change which pull samples a retarget uses.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: row-by-row pose publication and batch-level trail publication
- confidence: sure

## Pulling no columns can replace the poses used for a retarget
- where: src/engine/lanes/pull/pull.ts:414 (readAll)
- scenario: Use the gridded-independent moving x patch in test/engine/lanes/pull/history.test.ts's last-numeric-pull case. Read x at 100 and 200, sync to 300, and call pull([a], {}) before cueing from current. With retargets enabled this saves a whole pose at 300, so the retarget starts from x=30 instead of the last value the host pulled, x=20. Without retargets the empty column set creates no trail sample and leaves the last pull at 200.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: whole pose is retained without checking whether any column was read
- confidence: sure

## A failed pull can unstart a motion that its initialization callback already read
- where: src/engine/lanes/pull/early.ts:58 (Early.started) and src/engine/lanes/pull/early.ts:159 (Early.enter)
- scenario: Warm a pull of [a, b] with a spring on b at weight zero, as in the unstarted-motion case in test/engine/lanes/lanes.test.ts. Give the spring a from callback that reads b with mix.probe(b), guarded against reentry. Raise the weight and make an off-lane patch on a throw. While filling b ahead of reading a, the spring's outer slot(subject) returns the slot already started by the nested probe. The fill still records that slot as its own start and Early.enter clears the probe's delta. When a throws, rollback unstarts b, even though the callback already obtained a pose for it and a call to spring.read(b) should still see the run.
- evidence: read
- severity: medium
- fix: src/engine/lanes/crowd/sample.ts, src/values/motion/motions.ts
- size: design
- cause: start ownership guessed before a reentrant initializer runs
- confidence: likely

## A nested pull can overwrite the values attributed to an earlier outer row
- where: src/engine/lanes/pull/pull.ts:217 (pullBatch)
- scenario: Pull [a, b] into a two-element x column. While folding b, have its patch pull [c] into x.subarray(0, 1), reusing that part of the render buffer. If a wrote 2 and c wrote 6, the outer batch's watch callback and trail read back 6 for a. The batch had only one column, so overlap detection never staged it. The watch and trail should attribute 2 to the row that actually sampled a.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: snapshot isolation covers overlapping columns within one call only
- confidence: sure

## A cached lane run stamps rest state for an aside
- where: src/engine/lanes/pull/pull.ts:334 (readAll)
- scenario: Warm the list [b, a], with b served by a numeric lane and an off-lane patch naming only a. Initialize rest tracking with atRest. While probing a, have its patch pull [b, a] with a reentry guard. This is an aside because a's fold is under way. The warm lane prefix for b runs the rest comparison and stamps it anyway, while a cold list or the general path skips the rest comparison for the entire aside. With an equals callback on a channel with a rest, a callback failure can now break this read only when the lane prefix is warm.
- evidence: read
- severity: low
- fix: 
- size: line
- cause: lane prefix lacks the aside guard used by other paths
- confidence: likely

## Files read

src/engine/lanes/pull/early.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 8 findings, files read: 3 -->

