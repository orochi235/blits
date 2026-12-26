## A paused mix retains a new trail batch for every distinct pull list
- where: src/engine/lanes/pull/trail.ts:105 (Trail.record)
- scenario: Pause a mix before its first from-current cue and pull the same visible objects in their current sort order as the user rearranges them. Each distinct order adds a batch with its own subject list and column buffers at the same mix time, even though it supersedes the same per-subject channel values. The same growth occurs as filters change the visible subset. The frame never rotates while paused and nothing bounds its batch count.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/pull.ts
- size: design
- cause: trail deduplicates entire ordered batches instead of the values each subject needs
- confidence: sure

## A nested pull into a shared output buffer can poison the outer pull's retarget history
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: Pull [a, b] into a scalar x buffer. While a general-path patch reads b, have it legally pull [c] into the same buffer as scratch. The nested read overwrites row zero after a was written. The outer pull completes and records c's value under a, so the first from-current retarget of a can start from c's x or inherit the wrong speed. The trail should retain the value the outer pull read for a.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: the trail copies caller-owned output after later callbacks can overwrite it
- confidence: sure

## An earlier outer row outranks a later nested pull in retarget history
- where: src/engine/lanes/pull/pull.ts:249 (pullBatch)
- scenario: With lanes off and separate output buffers, pull [a, b] while a scalar voice weighted by a host closure gives a an x of 2. A patch that only reaches b changes the closure's weight and pulls [a], which now gives x of 7 at the same mix time. The inner pull is an allowed read of a different subject. Its trail entry gets an order before the enclosing batch finishes, so a subsequent from-current cue takes a's earlier x of 2. The latest read of a gave 7.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/trail.ts
- size: design
- cause: sample order is assigned to a batch on completion instead of each row when read
- confidence: sure

## Dropping a subject removes its trail lookup but leaves the object strongly reachable
- where: src/engine/lanes/pull/trail.ts:178 (Trail.forget)
- scenario: Pull an object, pull a different list to replace the last-position cache, and then drop the first object while the mix stays paused. The trail marks it forgotten or deletes its weak index entry, but the saved batch's list still holds the object. With no further clock advances or retarget cue that settles the trail, a removed object's data stays reachable indefinitely.
- evidence: read
- severity: medium
- size: design
- cause: forgetting a subject does not remove its strong reference from the batch list
- confidence: sure

## A throwing rest comparison leaves later rows' motion changes committed on lanes
- where: src/engine/lanes/pull/pull.ts:332 (readAll)
- scenario: Warm a repeated pull of laned springs with a custom channel equality comparison and enable rest stamps by asking atRest. Queue timed spring changes for those subjects. At the next pull let the equality comparison throw when checking the first row. The lane path queues the whole run and sets batch.read to its end before checking the first row. Cleanup treats the later rows as reached, retains their speculative spring changes, and flushes their outputs. The general path stops at the first row and never reaches those later springs.
- evidence: read
- severity: medium
- fix: src/engine/lanes/pull/columns.ts
- size: function
- cause: bulk read progress is recorded before per-row callbacks finish
- confidence: sure

## Switching to iterable pulls leaves the last array's subject snapshot reachable
- where: src/engine/lanes/pull/pull.ts:155 (pullBatch)
- scenario: Pull a large array of object subjects, drop those subjects, and replace the array with an iterable such as a Set of new subjects for all subsequent pulls. Successful iterable pulls replace the rows in the position cache, but only the native-array branch updates mix.pulling. The private snapshot of the old array therefore keeps every old object alive indefinitely, past the next pull through which the public API says it holds those subjects.
- evidence: read
- severity: medium
- size: line
- cause: the iterator branch bypasses the reusable array snapshot without clearing it
- confidence: sure

## Files read

src/engine/lanes/pull/early.ts
src/engine/lanes/pull/pull.ts
src/engine/lanes/pull/trail.ts

<!-- done: 6 findings, files read: 3 -->
