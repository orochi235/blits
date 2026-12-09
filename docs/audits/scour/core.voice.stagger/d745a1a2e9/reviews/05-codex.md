## History retains trace-only subjects beyond the history window
- where: src/engine/voice/stagger/staggers.ts:277 (Staggers.prune)
- scenario: Keep a looping staggered keys voice on a mix with finite history. On each frame, trace a fresh object subject without probing it live and discard the trace and subject. Trace planning calls delayAhead with hold enabled, so each subject is retained in the journal's strong reservation map. Sync past the history window and the journal still retains every subject and answer. The number of entries should stop growing with the number of expired trace requests.
- evidence: read
- severity: medium
- size: function
- cause: pruning skips the reservation map
- confidence: sure

## Seeking and branching loses an already-used revival reservation
- where: src/engine/voice/stagger/staggers.ts:188 (Staggers.takeReservation)
- scenario: Fully fade out a subject of a staggered tween started at 0, then retarget it at mix time 100 while its stagger callback returns 20. The retarget revives the subject and is stamped at voice time 80. First probe the subject in a later frame, consuming the reservation, and record a later call such as a cue of another voice. Seek back to the frame at 100, then make an unrelated taped call to fork the future. The seek restores the later meeting answer as AHEAD, the fork discards it, and the earlier reservation has already been deleted. If the stagger callback now returns 40, the new probe uses 40 and the already-kept retarget takes effect at mix time 120 instead of 100. The reservation made by the retained retarget should survive the fork.
- evidence: read
- severity: medium
- size: design
- cause: consuming a reservation erases its earlier frame stamp
- confidence: sure

## Projecting across a fade and revival reuses the released motion run
- where: src/engine/voice/stagger/strays.ts:205 (changeAhead)
- scenario: Let a tween reach 10, retarget it to 50, and probe until it reaches 50. Fade that subject out with a positive duration, sync past the fade, then revive it with an explicitly timed retarget. Seek back to before the fade and project forward through both calls. Live playback releases the old motion run when the fade completes, so the revival starts from the tween's fresh run. The projection removes the copied voice record and queues the retarget on the original motion, whose active run was restored by the seek. The projected retarget therefore takes its starting value from the run that the fade should have released.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/values/motion/motions.ts, src/values/motion/laws/changes.ts
- size: design
- cause: projected revival resets the voice record but keeps the underlying motion run
- confidence: sure

## Fading a waiting motion exposes a clock before its scheduled start
- where: src/engine/voice/stagger/strays.ts:263 (timeIn)
- scenario: Cue a tween with freeze before its delayed start and a positive starting seek, such as start 200 and seek 150. Probe its frozen subject at mix time 100, then start a whole-voice fade that lasts past 200. At 100 the voice is fading but still unstarted. A clockless motion read or untimed retarget now receives a valid extrapolated time of 50. The same voice before the fade returns no frame, and the voice's own unstarted check still says it has no running frame.
- evidence: read
- severity: medium
- size: line
- cause: pending-state test misses unstarted fading voices
- confidence: likely

## A second seek can leave discarded-branch stagger answers in the queue
- where: src/engine/voice/stagger/staggers.ts:203 (Staggers.fork)
- scenario: In a taped mix, meet a subject at 100, then drop and meet it at 200 with a different delay. Seek to before 100 and replay through new frames at 120 and 150, stopping short of the drop at 200. The transport's new frame sequence numbers exceed those from the original run, but the recorded drop and second delay are still AHEAD with their original sequence numbers. Seek from 150 back to the replayed frame at 120 and make a live drop to branch. The fork compares the old entries against the new frame number and keeps them, so the next probe can take the old second delay instead of asking for the live remeeting.
- evidence: read
- severity: medium
- size: function
- cause: branch invalidation compares original sequence numbers with replay frame numbers
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/strays.ts

<!-- done: 5 findings, files read: 4 -->
