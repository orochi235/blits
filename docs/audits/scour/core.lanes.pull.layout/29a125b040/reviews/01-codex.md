## Pull rejects ordinary rest-less tuple channels
- where: src/engine/lanes/pull/layout.ts:52 (columnsOf)
- scenario: A kit uses `last<[number, number]>()` for a position, and a voice produces [10, 20]. Pulling into a two-element Float64Array throws because the layout assumes one axis. The public pull API accepts number-array channels and should write both values.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: width inferred solely from rest or stock channel metadata
- confidence: sure

## The retarget trail grows indefinitely at a paused timestamp
- where: src/engine/lanes/pull/trail.ts:52 (Trail.record)
- scenario: Pause a live mix and repeatedly pull a changing viewport list at the same mix time. Each distinct list retains another snapshot and every new list scans the previous snapshots. Even with a fixed subject pool and the same requested column, the storage and search grow with the number of distinct list orders observed, although retargeting can only use the latest value per subject and channel at that timestamp.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: history deduplicates entire pull shapes within a timestamp
- confidence: sure

## Pull checks capacity before callbacks can grow its input array
- where: src/engine/lanes/pull/pull.ts:91 (pull)
- scenario: Pull an ordinary one-element subject array into a one-row column. A patch for that row appends a second subject before returning. The loop follows the array's new length, writes past the validated output span, and the trail can then throw when it tries to view two rows. The batch should write only the rows it validated or reject the extra row before processing it.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: capacity validated against a mutable array used again during callbacks
- confidence: sure

## A nested pull overwrites the outer pull's partially folded pose
- where: src/engine/lanes/pull/pull.ts:196 (readAll)
- scenario: With lanes off, a voice contributes 2 to subject A's x. The next voice's patch pulls subject B, whose x is 20, then contributes 3 to A. Both pulls fold into mix.scratch, so the inner pull overwrites A's accumulated 2 and the outer output can become 23 instead of 5.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the mix-wide scratch pose is reused while already in use
- confidence: sure

## Pull restores a dropped subject's retarget sample
- where: src/engine/lanes/pull/pull.ts:149 (pull)
- scenario: Pull A and B. A writes x = 30, then B's patch drops A. Drop clears A's trail and chain, but the outer pull records A again when it finishes. Cueing from current for a newly read A can start at the dropped x = 30 instead of its fresh pose.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts, src/engine/voice/drop.ts
- size: design
- cause: a completed batch records rows invalidated during the batch
- confidence: sure

## Pulls of other subjects evict both speed samples for a subject
- where: src/engine/lanes/pull/trail.ts:38 (Trail.record)
- scenario: Pull A at 0 and 16 ms, then pull only B at 32 and 48 ms. A retargeted from current has no pull samples left and loses A's measured speed, even though the host has never replaced either of A's readings. Empty pulls or pulls with no requested columns can likewise rotate away useful samples without observing any new values.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: sampling history rotates by global pull timestamp instead of subject readings
- confidence: sure

## The retarget trail takes the first occurrence of a repeated subject
- where: src/engine/lanes/pull/trail.ts:133 (poseIn)
- scenario: With lanes off, pull [A, B, A] while the weight signal for A reads an input that B's patch changes. A's two output rows have different x values, but building the index backward overwrites the last A's index with the first A's index. A retarget then uses the earlier value instead of the one most recently read.
- evidence: read
- severity: low
- fix:
- size: line
- cause: reverse index construction overwrites later duplicate positions
- confidence: likely

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/layout.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 7 findings, files read: 4 -->
