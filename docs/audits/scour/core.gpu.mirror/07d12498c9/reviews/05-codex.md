## A retarget queued by another subject's release misses the current GPU fold
- where: src/gpu/mirror.ts:187 (Mirror.prepare)
- scenario: Register A then B for a tween. At voice time 100, a pending retarget of A releases and its per-subject duration callback calls the tween's `set` on B at time 100. B had no pending work when the fold started. The mirror adds B to the work set only after the advance loop, so it uploads B's previous stretch. A CPU probe of A followed by B sees the set on B at 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: changes raised during advance only enter the row-writing pass
- confidence: sure

## Dropping a subject during another subject's release leaves its old GPU row mapped indefinitely
- where: src/gpu/mirror.ts:203 (Mirror.prepare)
- scenario: Fold two numbered subjects A and B in a named tween. B is playing a single stretch with no pending changes. Change the data read by B's initializer. When A's next timed retarget releases, have its per-subject duration callback drop B once while B stays in the GPU registration list. The release notifies the mirror, but the notification is cleared after the only recheck pass. The mirror reads B's released slot and continues drawing its old stretch on later folds. A fresh read of B should start it with the new initializer value.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: release notifications raised during advance bypass slot revalidation
- confidence: sure

## An initializer can invalidate an earlier first stretch before the mirror starts watching
- where: src/gpu/numbering.ts:38 (Numbering.constructor)
- scenario: Register two unmet subjects A and B for a named spring. A's initializer reads its start from mutable data. While B initializes, update A's start and call `mix.drop(A)` once. The drop clears A's cached first stretch in Motions, which has no listener from the new mirror yet. Numbering's second pass checks only numbered subjects, so the mirror keeps drawing A's invalidated first stretch even though a fresh CPU read uses the updated start.
- evidence: read
- severity: low
- fix: src/gpu/mirror.ts
- size: function
- cause: first stretches are cached across initializer callbacks before the watch is installed
- confidence: sure

## An uninitialized motion voice that reaches no registered subjects can overflow the fold stack
- where: src/gpu/mirror.ts:81 (Mirror.number)
- scenario: On a mix with scalar channel x, cue a fresh spring on x naming subject A. Register only another subject B on the GPU side and request x after the cue starts. No row reaches the spring, so Numbering initializes no run and the patch's axis count stays at -1. The mirror uses stride 0 while the scalar runner expects stride 6. GPU preparation invalidates the packed runner and dispatch retries, but the same patch packs and the mismatch recurs until the stack overflows. B should receive the channel's rest value.
- evidence: read
- severity: high
- fix: src/gpu/prepare.ts, src/gpu/mirrors.ts
- size: function
- cause: mirror stride depends on an initializer that reach filtering can skip
- confidence: sure

## The dirty-row diagnostic omits rows that the next prepare will rewrite
- where: src/gpu/mirror.ts:135 (Mirror.dirtyRows)
- scenario: Queue a retarget on one row for voice time 600, prepare at 599, and take the upload ranges. With no further host change or anchor move, call `dirtyRows()` just before preparing at 616. It returns an empty array even though that prepare commits the due retarget and uploads the row. The method documents its result as the rows that will be written next.
- evidence: read
- severity: low
- fix:
- size: line
- cause: the diagnostic includes touched slots and omits due slots
- confidence: sure

## Files read

src/gpu/anchors.ts
src/gpu/mirror.ts
src/gpu/numbering.ts
src/gpu/region.ts
src/gpu/run-row.ts

<!-- done: 5 findings, files read: 5 -->
