## A motion retarget inside an existing stagger asks for a different delay
- where: src/engine/voice/stagger/strays.ts:360 (firstTime)
- scenario: Cue an unnamed tween with a stagger of 200 ms, probe its subject at 40 ms so it is met but still waiting, and let the host's stagger callback start returning 20 ms. Retarget without a time at 60 ms and project before probing again. The live record still has the 200 ms delay, but frameOf returns NaN during that wait and firstTime asks for a fresh answer. The tape fallback consequently stamps the projected retarget at local time 40 instead of 0.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: the fallback ignores the delay of the current held record
- confidence: sure

## A throwing stagger callback leaves a faded subject revived
- where: src/engine/voice/stagger/strays.ts:174 (motionOwner.revive)
- scenario: Probe a subject in an unnamed motion voice, fade it out, then call motion.to to bring it back. If stagger throws on the revival, the call exits before queuing the retarget, but unpart has already removed the fade marker. Once the callback recovers, a probe meets the subject and plays the motion again despite the failed change.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: function
- cause: the revival changes reach before obtaining the callback answer
- confidence: sure

## History-free traces keep every trace-only primitive subject on the live voice
- where: src/engine/voice/stagger/delay.ts:107 (delayAhead)
- scenario: On a mix without history, keep a looping unnamed keys voice with stagger and repeatedly use trace(now, now + 200).of(id, 'x') for fresh numeric subject IDs. Discard each trace without ever probing those subjects live. The exact trace planner reserves the answers in the strong side of the voice's Store. Further syncs have no sweep for those entries, so discarded diagnostic reads leave an ever-growing cache on the voice.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: the history-free fallback loses the trace-only reservation lifetime
- confidence: sure

## An unprobed motion revival leaves its delay journal pinned after the voice expires
- where: src/engine/voice/stagger/staggers.ts:485 (Staggers.prune)
- scenario: In a history mix, probe a staggered tween subject, fade it out, and use motion.to to revive it without probing it again, as in the unprobed-revival case in test/engine/voice/stagger-seek.test.ts. Fade the whole voice out and sync past the history window. Its ordinary journal entries expire, but the revival's permanent reservation still counts toward size. The mix's journal ledger then retains the journal and subject indefinitely. Repeating this with new voices grows the ledger even after those voices disappear from history.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/mix/move.ts
- size: design
- cause: reservation retention has no end-of-voice cleanup
- confidence: sure

## A revival at a held clock time can lend its old stagger to a new tape branch
- where: src/engine/voice/stagger/strays.ts:176 (motionOwner.revive)
- scenario: Fade an unnamed staggered motion subject out in a taped mix and hold the mix clock at that time. Save a frame with the subject faded, advance a held frame, then revive it with motion.to and leave it unprobed. Seek to the saved frame and start a new branch with an unrelated cue at that same mix time. The reservation moves ahead on the seek, but it carries the previous call's stamp because revive reserves before recordChange records the motion. The fork treats it as shared at the equal mix time, and a revival on the new branch reuses the abandoned call's answer even when stagger now returns another delay.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts, src/engine/history/tape/stagger-branches.ts
- size: function
- cause: the reservation is attributed to the tape position before its host call
- confidence: likely

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 5 findings, files read: 6 -->
