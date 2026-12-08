## Editing a held pose while paused fabricates release velocity
- where: packages/rapier/src/holds.ts:126 (Authored.hold)
- scenario: A body has been held at x=0 and x=1 on successive frames 16 ms apart. Pause and change the authored position to x=10, then sync again at the same mix time. The hold keeps the old x=0 reference and 16 ms interval with the new x=10 pose, so the next physics step assigns 625 units/s instead of preserving the pre-pause 62.5 units/s. The same mismatch can create angular velocity.
- evidence: read
- severity: medium
- size: function
- cause: new pose paired with stale velocity reference
- confidence: sure

## Finished authored handles accumulate indefinitely with a history store
- where: packages/rapier/src/holds.ts:98 (Authored.hold)
- scenario: Keep one body in a long-running scene with a history store and cue a fresh short authored voice on it each time the user grabs it. After each voice leaves memory the driver inserts its handle into a strong Map. A session that continues forward without seeking never removes any of those entries, so even if the caller drops every handle, RAM grows with the total number of old grabs. The store is supposed to let finished history leave memory.
- evidence: read
- severity: medium
- size: design
- cause: strong references to all paged authored handles
- confidence: sure

## Futures that diverge with a call at the same host time share one frame-log key
- where: packages/rapier/src/frames.ts:84 (FrameLog.stash)
- scenario: Make an impulse immediately after a frame, play ahead, seek to an earlier frame, sync again to the original impulse frame, and make a different impulse before the tape replays the original on the following frame. The tape can keep distinct entries with the same timestamp at that fork. The physics driver treats matching next-call timestamps as replay of the same future, and the frame log has only one slot for the pair of timestamps even if both futures are stashed. Switching between those futures can keep or restore the other future's pushes, holds, and goals.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts, packages/rapier/src/tape.ts
- size: design
- cause: timestamps used as branch identities
- confidence: likely

## A frame exactly at the lower tolerance bound masks a matching frame
- where: packages/rapier/src/frames.ts:72 (FrameLog.has)
- scenario: With stepMs=125, EPS is 0.125 ms. Sync frames at mix times 999.875 and 1000, then pause and sync again at 1000. The lookup finds 999.875 and rejects it at the strict boundary without checking the exact match at 1000. The driver replaces the existing frame at 1000 with the paused frame's readings even though it intends to preserve what the original frame read.
- evidence: read
- severity: low
- size: function
- cause: inclusive lower-bound lookup paired with strict acceptance
- confidence: sure

## A frame just before a fixed-step boundary can supply the next frame's force
- where: packages/rapier/src/frames.ts:58 (FrameLog.at)
- scenario: Use a 1000/60 ms fixed step and sync at mix times 0, 16.66 and 17 ms. Change the force after the 16.66 ms sync. The first step ends at roughly 16.667 ms and is owed by the 17 ms frame, but the lookup uses end minus EPS and returns the 16.66 ms frame, which took no step. The step uses the old force, hold and goal instead of the new frame's data.
- evidence: read
- severity: medium
- fix: packages/rapier/src/physics.ts
- size: design
- cause: tolerant timestamp lookup admits frames before the step they are queried for
- confidence: sure

## Replaying from inside a long frame overwrites inputs for steps before the seek point
- where: packages/rapier/src/frames.ts:125 (FrameLog.record)
- scenario: With 16 ms steps, sync at 0 and then 48 ms with force A, so the 48 ms record covers steps ending at 16, 32 and 48 ms. Seek to 24 ms, change the sampled force to B, and sync to 48 ms again. Replacing the record at 48 throws away the only copy of A for the step ending at 16. A later replay from the initial snapshot to 16 then uses B, even though that step precedes the seek point.
- evidence: read
- severity: medium
- size: design
- cause: a frame spanning the seek point has no retained prefix
- confidence: likely

## Files read

packages/rapier/src/frames.ts
packages/rapier/src/holds.ts

<!-- done: 6 findings, files read: 2 -->
