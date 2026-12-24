## A paused mix retains every distinct batch pulled at its current time
- where: src/engine/lanes/pull/trail.ts:103 (Trail.record)
- scenario: Pause a mix before its first current retarget and keep pulling one visible subject at a time as the visible set changes. Each distinct list at the same sampled time adds a pull record with copied numeric buffers. Even dropping each outgoing subject leaves the record and its buffers in the frame. An indefinitely paused mix accumulates storage with every distinct batch, although replaying the latest sample needs only the latest value per subject and channel.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: frame history keyed by complete pull batches
- confidence: sure

## A pull with no sampled channels hides an earlier usable pose
- where: src/engine/lanes/pull/trail.ts:259 (poseIn)
- scenario: Pull a subject's x while it is moving, advance the clock, and pull the same subject with an empty columns object or only a supported zero-width vector. Cue a retarget from current. The later call contributes an empty pose, so baseFor folds x afresh instead of using the last pose the caller actually sampled. It can also evict a frame used to measure x speed.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: empty sample recorded as a pose
- confidence: sure

## Shrinking the input array in a patch makes pull read a phantom subject
- where: src/engine/lanes/pull/pull.ts:129 (pullBatch)
- scenario: Extend the array-mutation case in test/engine/lanes/pull/batch-edges.test.ts to start with two object subjects. The patch for the first calls subjects.pop(). The saved size is still two, but the second lookup now yields undefined. An ordinary object patch reading subject.x throws, even though the caller supplied two valid subjects when pull began. A custom iterable producing those same two subjects is snapshotted before the patch runs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: validated size paired with a live array
- confidence: sure

## A later nested read can replace an earlier row in the retarget trail
- where: src/engine/lanes/pull/pull.ts:190 (pullBatch)
- scenario: With lanes disabled, pull [a, b] into one x column. The patch for b pulls c into a one-row view of the same buffer at row zero, then returns b's pose. This is a permitted nested read. The outer call's trail labels c's x as a's x because it copies the output after both patches finish. The trail should preserve the number the outer pull sampled for a, as it already does when separate columns overlap.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: delayed sampling from mutable output
- confidence: sure

## Dropping a subject can leave it strongly held by a paused pull trail
- where: src/engine/lanes/pull/trail.ts:191 (Trail.forget)
- scenario: Pull a batch of objects, drop one of them, and later pull a different batch at the same paused time so the dropped object is no longer in the last pull's head cache. Release the host reference. The old batch's list still strongly references the dropped object. This remains true after a lookup creates the index, since deleting the index entry never clears the list row. The paused mix can keep the object and everything it owns until time advances or a current retarget settles the trail.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: deletion marks leave original subject references
- confidence: sure

## Files read

src/engine/lanes/pull/probes.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/sample.ts
src/engine/lanes/pull/trail.ts

<!-- done: 5 findings, files read: 4 -->
