## Resuming a paused clock rewrites retained announcements from the pause
- where: src/engine/time/transport/pace.ts:198 (Pace.firstKept)
- scenario: On a mix without history, sync at 100, set rate to 0, and sync at 200. Announce a mark with host timestamp 150 and then set rate to 1. The announcement initially belongs at mix time 100. The resume clock also starts at mix time 100, so the pruning loop treats the paused clock as disposable even though the announcement still needs it. Reading host time 150 through the resume clock moves the mark to mix time 50.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts, src/engine/time/transport/transport.ts
- size: function
- cause: elapsed-time pruning discards a plateau still needed by a retained host timestamp
- confidence: sure

## A bare transport can answer an old timestamp for a time ahead of its reverse clock
- where: src/engine/time/transport/pace.ts:96 (Pace.timeOf)
- scenario: On a bare transport, sync at 0 and 100, set rate to -1, and sync at 125. Mix time is now 75 and continues falling. when(90) returns host timestamp 90 from the old forward clock, although 90 is ahead of the current mix time and the current clock will never reach it. The public when contract calls for Infinity in this case.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: historical inversion runs before checking the current direction for a future query
- confidence: sure

## An unseen staggered subject can wait an extra stagger interval after a sleeping retarget
- where: src/engine/time/transport/doze.ts:107 (wakeMotions)
- scenario: Cue a constant tween from 0 to 0 with no subject list and a stagger of 150 ms. Start at 0, sync at 100 without probing the subject, and read inert. Retarget that subject to 10 while asleep, then sync at 200. The change's firstAt was clamped to 0 at the sleeping frame. Wake adds the full 100 ms of voice advancement, stamping the retarget at subject time 100 even though the subject is at time 50 on wake. The first 50 ms of the tween are therefore delayed by 50 ms.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/history/tape/project.ts
- size: function
- cause: a subject-local time clamped at its start is shifted by an unclamped voice-time delta
- confidence: sure

## A sleeping child clock write takes effect too early when its owner rewinds
- where: src/engine/time/transport/doze.ts:67 (wakeVoice)
- scenario: Give an owner a 100 ms child that freezes after its pass. Sync at 0 and 1000, read inert, set the child's rate to 0, then sync at 2000. Seek the owner back to elapsed 1500 and read the child's rate. The child still reports 0 although the write counted from owner time 2000 and the prior rate of 1 should be restored. The wake moves anchorNow to 2000 but leaves clockSince at 1000, and unfit chooses the segment by clockSince.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts
- size: function
- cause: wake moves the clock anchor and leaves the owned clock's segment boundary behind
- confidence: sure

## Files read
src/engine/time/transport/doze.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/pace.ts
<!-- done: 4 findings, files read: 3 -->
