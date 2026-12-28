## A second rewind can keep a target rejection from a future frame for object subjects
- where: src/engine/history/seek/restored.ts:196 (Restored.sort)
- scenario: Probe an object subject that a stateless voice's target rejects, then drop it in a later frame. Seek to between the rejection and the drop, then seek to before the rejection without probing the subject in between. The first seek holds the rejection in `went`, but the second never reclassifies it because the subject is an object. A probe on the new branch restores the future rejection even if the target would now accept the subject. The same sequence with a string key discards the rejection and asks the target again.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: earlier seeks reclassify only primitive-keyed pending records
- confidence: sure

## Reading or dropping a restored string subject leaves its old state pinned until another rewind
- where: src/engine/history/seek/restored.ts:276 (Restored.from)
- scenario: Use string subject IDs with a stateful voice, drop many previously probed subjects, and seek to before the drops. Probe or drop those IDs again and continue forward beyond the history window. The old records leave `went`, but `standing` still holds each pre-rewind state and its snapshots until another rewind or a clear. The restored records should stop holding the old states after being read or dropped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the pending-record index keeps strong references after removal
- confidence: sure

## Aging out paused frames erases subject state needed by an earlier retained frame
- where: src/engine/history/seek/leavings.ts:77 (Leavings.expire)
- scenario: With a 100 ms in-memory history and tape, probe a subject on a stateful voice at mix time 50, pause at 60, and drop the subject in an early paused frame. Keep syncing at rate 0 until that frame ages out. The frame at 50 stays seekable because mix time is still 60, but the drop's leaving has been removed from both indexes. Seeking to 50 and probing starts the subject afresh instead of restoring its pre-drop state.
- evidence: read
- severity: high
- fix:
- size: design
- cause: frame expiry doubles as expiry of records needed by older frames
- confidence: sure

## Files read

src/engine/history/seek/cut.ts
src/engine/history/seek/leavings.ts
src/engine/history/seek/restored.ts

<!-- done: 3 findings, files read: 3 -->
