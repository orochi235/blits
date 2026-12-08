## Pull assumes a rest-less numeric array has exactly one element
- where: src/engine/lanes/pull/layout.ts:52 (columnsOf)
- scenario: A mix with a `last<[number, number]>()` channel contributes `[3, 4]`. Probing gives the pair, and the public Columns type accepts a Float64Array for it. Pull gives the channel a width of one and rejects the folded pair even when the output has two elements per subject.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: unknown array width defaults to scalar width
- confidence: sure

## Distinct pulls accumulate indefinitely at a paused mix time
- where: src/engine/lanes/pull/trail.ts:52 (Trail.record)
- scenario: With no current retarget, pause a mix and keep pulling a changing selection, such as one visible object at a time while scrolling. Each new selection at the same mix time adds another retained subject list and column copy. The two-frame limit never rotates while paused, and each miss also searches the growing set of older pulls.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: same-time storage is keyed by entire pull shape and has no bound
- confidence: sure

## Retarget sampling uses the first occurrence of a repeated subject
- where: src/engine/lanes/pull/trail.ts:135 (poseIn)
- scenario: With lanes disabled, pull `[subject, subject]` while a sum voice contributes 4 and its weight callback returns 0.75 and then 1. The two rows are 3 and 4. A subsequent current retarget uses 3 as the recorded value even though the last read produced 4. The backward index loop overwrites the last row with the first.
- evidence: read
- severity: low
- fix:
- size: line
- cause: reverse index construction overwrites later rows
- confidence: sure

## A nested pull overwrites the pose that the outer pull is still folding
- where: src/engine/lanes/pull/pull.ts:196 (readAll)
- scenario: With lanes disabled, one voice contributes 1 for A and 10 for B. A later voice runs a guarded pull of B from its weight callback for A, then contributes 2 for A. The inner pull resets the shared scratch and leaves B's value there, so the outer pull adds 2 to 10 instead of 1. Using probe for the outer read with its own pose gives 3.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: an active fold's scratch is reused by a nested call
- confidence: sure

## Overlapping output views produce different values on the lane and general paths
- where: src/engine/lanes/pull/columns.ts:205 (flush)
- scenario: Supply x as buffer positions 0–1 and y as positions 1–2, in that key order, with x rows 1 and 2 and y rows 10 and 20. The general path writes by row and leaves 2 at position 1. The lane path writes by column and leaves 10 there. The same valid views and poses produce different buffer contents after the lanes warm up.
- evidence: read
- severity: low
- fix: src/engine/lanes/pull/pull.ts
- size: function
- cause: column batching changes the write order for aliased destinations
- confidence: sure

## Pull restores a dropped subject's retarget history after a later row drops it
- where: src/engine/lanes/pull/pull.ts:149 (pull)
- scenario: Pull A followed by B, and let B's general-path patch call drop(A). Drop clears A's saved samples, but the end of the pull records A's pre-drop row from the original list. If A is used again, a current retarget can start from that pre-drop pose even though A has had no reads since it was dropped.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/lanes/pull/trail.ts
- size: design
- cause: end-of-call recording ignores drops between reads
- confidence: sure

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/layout.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 6 findings, files read: 4 -->
