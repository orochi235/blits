## A paused mix retains every distinct subject dropped during a stagger
- where: src/engine/voice/records/held.ts:203 (sweepMeetings)
- scenario: Pause a mix with finite in-memory history and a general spring voice with a positive stagger. On each host sync, probe and drop a new object subject. The drop removes its live meeting, and held-frame expiration removes the middle frames, but the sweep keeps the newest removal of every distinct subject and trimMeetings only trims against the oldest frame, which stays fixed while paused. The log strongly retains every object until the clock advances, so its memory grows indefinitely even though only a bounded window of recent frames can be sought.
- evidence: read
- severity: medium
- fix: src/engine/history/frames.ts
- size: design
- cause: deduplication only compares removals of the same subject
- confidence: sure

## Dropping an object can lose its live record before its key lookup throws
- where: src/engine/voice/records/held.ts:275 (unkey)
- scenario: Use a history store and a keyOf backed by an object registry that throws for unregistered objects, like the lookup-refusal pattern exercised in test/held-keys.test.ts. Probe a registered object during a staggered spring's delay, then unregister it and call drop. dropIn has already deleted the live record when unkey calls keyOf again, so the throw interrupts removal from met and release of motion state. Re-registering the object and retrying drop cannot clear its old paging key because dropIn now sees no live record and skips unkey. The key already assigned to the removed record should suffice for cleanup.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/voice/fade.ts
- size: design
- cause: teardown recomputes the subject key after deleting the record
- confidence: sure

## Files read

src/engine/voice/records/held.ts
src/engine/voice/records/record.ts

<!-- done: 2 findings, files read: 2 -->
