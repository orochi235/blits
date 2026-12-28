## Timing can report a different stagger from a meeting made inside its callback
- where: src/engine/voice/stagger/delay.ts:93 (delayAhead)
- scenario: Call timing with a subject the voice has yet to meet. Its stagger callback probes that subject once, using a recursion guard that returns 20 ms for the nested stagger, then returns 80 ms for the outer call. The probe commits a 20 ms delay, but timing reports 80 ms and reserves it after the meeting. It should use the delay of the meeting that already stood, as the normal record creation path does when a callback reads the mix.
- evidence: read
- severity: medium
- fix: src/engine/marks/timing.ts
- size: function
- cause: no record recheck after a reentrant stagger callback
- confidence: sure

## A throwing stagger leaves a faded subject revived and its tape branch detached
- where: src/engine/voice/stagger/strays.ts:173 (motionOwner.revive)
- scenario: Fade a motion subject out, play on, then seek back to a frame where it was faded and a later tape call is still ahead. Call motion.to for that subject with a stagger callback that throws once. The revival forks the future and clears the parting before asking. The throw prevents the motion change from being queued or recorded, but a subsequent probe can show the subject again and branch settlement skips the old future because it still sees a branch start in progress. The failed retarget should leave the fade and replay answers in place.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/stagger-branches.ts, src/engine/voice/fade.ts
- size: design
- cause: revival and branch fork commit before the callback succeeds
- confidence: sure

## Dropping the last stray can erase an unrelated retained motion run on retirement
- where: src/engine/voice/stagger/strays.ts:61 (unplay)
- scenario: On a mix without history, cue a tween with subjects [a], probe a, call motion.to for b, then drop b and retire the voice. The out-of-list write registers b as a stray, and drop deletes b from the subject index without removing its now-empty entry for the motion. Retirement treats that empty entry as a reason to release every run, so motion.read(a, 50) loses the retained run that a single retired voice normally leaves available for explicit-time reads.
- evidence: read
- severity: medium
- fix: src/engine/voice/drop.ts, src/engine/voice/stagger/stray-subjects.ts
- size: function
- cause: an empty stray index still triggers whole-motion cleanup
- confidence: sure

## Retargeting inside a stagger asks for a delay the subject already has
- where: src/engine/voice/stagger/strays.ts:360 (firstTime)
- scenario: Probe a motion subject with a 100 ms stagger, then issue an untimed motion.to at voice elapsed 50 ms. The record already has its 100 ms delay, but frameOf returns NaN until that delay runs out and firstTime asks stagger again. If the callback now returns 0, the unstamped change gets a firstAt of 50 instead of 0. Read-ahead motion evaluation can then omit the retarget during the subject's first 50 ms of motion.
- evidence: read
- severity: medium
- size: line
- cause: first-time calculation ignores the met record's delay
- confidence: sure

## Switching stagger branches can grow the journal at a fixed frame
- where: src/engine/voice/stagger/staggers.ts:343 (Staggers.fork)
- scenario: Keep a staggered voice with one answer before a fork and distinct answers ahead on two branches. Seek behind the fork, then repeatedly switch between the saved branches and ask timing for a subject with an answer ahead. Each settlement removes the outgoing entries by leaving holes, then appends the incoming entries. With the common given entry at the front and each outgoing future at the tail, pruning stops at the common entry, the append preserves the ordered flag, and the removals never count toward compaction. The backing array grows with branch switches while time, the history window, and the number of retained answers stay fixed.
- evidence: read
- severity: medium
- size: function
- cause: fork removals bypass journal compaction accounting
- confidence: sure

## A same-time branch can reuse the old branch's unprobed revival stagger
- where: src/engine/voice/stagger/strays.ts:176 (motionOwner.revive)
- scenario: With the mix paused at 100 ms, save a frame where the subject is faded, then retarget on a later frame at the same mix time. Leave the subject unprobed, reserving a 20 ms delay. Seek to the saved frame by frame number and immediately retarget with the callback now answering 40 ms. The old reservation becomes an ahead entry on rewind. When there was no intervening tape call, its place matches the fork because it was recorded before the old retarget was stamped. The new retarget uses 20 ms even though the delay was first asked inside the old branch's call.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/stagger-branches.ts, src/engine/voice/stagger/delay.ts
- size: design
- cause: revival reservation is attributed to the tape position before its call
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 6 findings, files read: 6 -->
