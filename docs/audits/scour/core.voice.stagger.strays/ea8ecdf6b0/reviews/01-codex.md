## Retargets accumulate duplicate invalidations while the current frame stays open
- where: src/engine/voice/stagger/strays.ts:260 (unshow)
- scenario: Probe a tween on a mix with lanes, then issue repeated `to(subject, value)` calls while the host is holding the frame open. Every call adds the same held record to `m.unshown`. The array grows with the number of writes until the transport ticks, although a single invalidation per record is enough.
- evidence: read
- severity: medium
- fix: src/engine/mix/mixer.ts
- size: function
- cause: duplicate deferred invalidations
- confidence: sure

## A projected revival can start an untimed tween before its first live sample
- where: src/engine/voice/stagger/strays.ts:366 (changeAhead)
- scenario: Probe a subject, fade it out, and revive it with an untimed retarget at voice time 100 after its stagger callback starts returning 150. Leave the subject unprobed, seek to just before the retarget, and project to voice time 200. The projected run files the retarget at its clamped first-time estimate of 0, so a linear 100 ms tween is already halfway to the target at subject time 50. Live replay with its first probe at that same time stamps the still-untimed retarget at 50 and shows the start of the tween.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: function
- cause: preview estimate used as a committed change time
- confidence: sure

## A replayed sleeping retarget loses the delay still owed at the time of the write
- where: src/engine/voice/stagger/strays.ts:299 (recordChange)
- scenario: While a taped mix sleeps on a settled tween, retarget an unprobed subject whose stagger leaves its local time at -400 ms. A wake that advances the voice by 500 ms lands the live change at local time 100. Replay the write by seeking into the sleep, then branch and wake with the same elapsed advance. The taped change carries firstAt = 0 and omits firstUnclamped. Requeueing preserves firstAt and skips recomputing the negative local time, so the wake dates the retarget at 500 and the subject waits an extra 400 ms.
- evidence: read
- severity: medium
- fix: src/values/motion/laws/changes.ts
- size: line
- cause: sleeping tape payload drops the unclamped first time
- confidence: likely

## The weak iterable registry retains and scans its historical peak after explicit drops
- where: src/engine/voice/stagger/stray-subjects.ts:31 (StraySubjects iterator)
- scenario: Keep a motion patch playing while a second voice using it retires with a large named batch. This puts the batch into the persistent stray-subject registry. Drop the entire batch and continue playing the first voice. The empty registry still owns the number table and free list sized for the entire batch, and clearing the patch's strays eventually scans every former slot even though none remains. The same peak-sized scan applies when a mix has played many motion patches and collected all but a few.
- evidence: read
- severity: low
- fix: src/engine/voice/stagger/strays.ts, src/engine/voice/drop.ts, src/engine/subject/numbers.ts
- size: design
- cause: released slots remain in an untrimmed high-water index
- confidence: sure

## An unseen staggered subject can lose a stretch its second voice still needs
- where: src/engine/voice/stagger/strays.ts:135 (motionOwner.least)
- scenario: Play the same tween on two mixes without history. The second voice uses an unnamed stagger that returns 0 for a subject it has probed and 800 ms for A, which it has yet to probe. The first mix probes A and commits a change at local time 500. Advance both clocks to 1000 and probe A on the first mix again. Pruning treats the second voice as already at 1000 for A because its largest observed delay is 0. On the second mix's first probe of A at 1000, A is actually at local time 200 and needs the discarded stretch.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: observed stagger maximum used as a bound on an unseen subject
- confidence: sure

## Files read

src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 5 findings, files read: 2 -->
