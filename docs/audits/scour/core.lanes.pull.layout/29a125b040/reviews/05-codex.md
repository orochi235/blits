## Overlapping output columns corrupt the pose used by the first retarget
- where: src/engine/lanes/pull/trail.ts:92 (Trail.record)
- scenario: Use the overlapping views from the row-order test, where subjects 1 and 2 produce x = [1, 2] and y = [10, 20]. The row-order writes correctly leave shared storage [1, 2, 20], but the trail copies 2 as subject 1's y. A first retarget from 'current' on that channel starts from 2 instead of the folded pose's 10.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: trail snapshots aliased destinations after all row writes
- confidence: sure

## A paused mix retains every distinct batch pulled at its frozen time
- where: src/engine/lanes/pull/trail.ts:63 (Trail.record)
- scenario: Pause a mix and continue rendering while the visible list changes, for example by panning through subjects. Every distinct list pulled at that mix time retains its own row references and full column copies. Fixed-size lists and reused output buffers still accumulate memory indefinitely, even as the same finite set of subjects is pulled in new combinations. Retargeting only needs the latest reading per subject and channel at that time.
- evidence: read
- severity: medium
- size: design
- cause: trail keys same-time readings by whole batch identity
- confidence: sure

## Dropping a subject mid-pull also erases a later read of that subject
- where: src/engine/lanes/pull/trail.ts:77 (Trail.record)
- scenario: Combine the duplicate-subject and mid-pull drop cases from test/engine/lanes/pull/batch-edges.test.ts. Pull [a, b, a] and have b's patch call mix.drop(a). The final row reads a again with fresh state, but the trail's batch-wide forgotten set suppresses both rows for a. A first retarget from 'current' therefore misses a's last read and falls back to folding again.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: a drop is tracked per subject for the entire batch instead of by read order
- confidence: sure

## Pull assumes one axis for a replacement tuple with no rest
- where: src/engine/lanes/pull/layout.ts:60 (columnsOf)
- scenario: Define a position channel with last<[number, number]>() and cue a patch that writes [12, 24]. Probe returns the pair. Pull into a two-element Float64Array typechecks and passes the capacity check, then writeValue throws because the layout assumed one axis. The numeric-array pull contract promises both numbers in that row.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts, src/types/mix.ts
- size: design
- cause: layout requires width metadata that generic replacement channels lack
- confidence: sure

## Pull silently skips own non-enumerable output columns
- where: src/engine/lanes/pull/layout.ts:40 (columnsOf)
- scenario: Use an output class with a typed own x field installed as a non-enumerable property, for example by a decorator or descriptor. Pull accepts the instance as Columns<{ x: number }>, but leaves x's Float64Array unchanged. An equivalent getter declared on the class prototype is found and written.
- evidence: read
- severity: low
- size: line
- cause: own columns are discovered by enumeration while inherited columns are discovered by presence
- confidence: sure

## At-rest queries ignore the pose just returned by pull
- where: src/engine/lanes/pull/pull.ts:311 (readAll)
- scenario: In the reported-level scenario from test/engine/mix/signals/rests.test.ts, initialize atRest tracking, then on a new frame pull a subject while its x is 10 and set its weight level to 0 before calling atRest. A probe would stamp the displayed pose and atRest would return false for the frame. Pull leaves no stamp, so atRest evaluates the changed input and returns true while the displayed x is still 10.
- evidence: read
- severity: medium
- size: design
- cause: pull omits the at-rest bookkeeping for both folded and queued reads
- confidence: sure

## A pull can commit a motion for a row that a patch replaces before it is read
- where: src/engine/lanes/pull/pull.ts:208 (markRead)
- scenario: Warm a no-history pull of [a, b]. Give b an active crowd motion with an already timed change due on the next frame, and have a's off-lane patch replace list[1] with c when that frame is pulled. Before running a's patch, the lane fill sees b marked as certain and can commit its due change. The row loop then reads c and never reads b. The same kind of synchronous host-list edit is exercised by test/engine/mix/debug/tap.test.ts. The fill optimization is restricted to subjects the pull actually reads.
- evidence: read
- severity: low
- size: design
- cause: certainty marks come from a mutable list still read live after user callbacks
- confidence: likely

## Files read

src/engine/lanes/pull/columns.ts
src/engine/lanes/pull/layout.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 7 findings, files read: 4 -->
