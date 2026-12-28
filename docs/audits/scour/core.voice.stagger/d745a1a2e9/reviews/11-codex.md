## Saving a branch can move its first stagger answer behind a later drop
- where: src/engine/voice/stagger/staggers.ts:343 (fork)
- scenario: Cue an unnamed stateful voice and save a frame before it meets a subject. Probe the subject for delay 20, drop it later, then probe it for delay 40. Seek to the saved frame, replay through just the first probe, and seek back again. The journal correctly queues the remade 20 before the pending drop and 40, but the remade entry was appended to the journal after both. Start a new branch at the saved frame, then select the original branch and seek and probe before its drop. The detached future was built in journal insertion order, so its queue starts with the drop and the live meeting skips it and takes 40 instead of 20.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design
- cause: branch detachment uses insertion order instead of replay order
- confidence: sure

## Stagger answers expire before the store-backed history that needs them
- where: src/engine/voice/stagger/ledger.ts:8 (pruneStaggers)
- scenario: Use a history store, a short in-memory window and an unnamed stateful looping voice whose stagger varies. Save a frame before a subject's first probe, probe it with delay 20, and advance until both frames are on the store. Seek back before the meeting, then replay and probe with the callback now returning 40. The journal pruned the original answer with the memory window, and the store has no stagger entry to restore for this still-active voice. The replay asks again and starts the subject at a different time even though history reaches the saved frame.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts, src/engine/voice/stagger/delay.ts, src/engine/history/unpage-voice.ts
- size: design
- cause: journal expiry is based on memory reach without paging evicted answers
- confidence: likely

## Timing queries retain unprobed string subjects indefinitely without history
- where: src/engine/voice/stagger/delay.ts:107 (delayAhead)
- scenario: After the first sync, use timing(handle, { subjects: [id] }) to inspect successive string IDs against a long-lived unnamed staggered voice in a mix without history. The IDs are only inspected and never probed. Each timing query passes 'trace', and this path inserts the delay into the strong side of the per-voice Store. Those entries have no expiry and grow with every distinct ID even after the caller discards all the results.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: design
- cause: no-history trace reservations share permanent meeting storage
- confidence: sure

## A stagger callback that throws leaves a faded subject revived
- where: src/engine/voice/stagger/strays.ts:174 (motionOwner.revive)
- scenario: Probe a subject of an unnamed staggered tween, fade that subject out, and let the fade finish. Call tween.to for the subject while its stagger callback is temporarily throwing. The call fails before it queues a retarget, but unpart already ran. After the callback recovers, probing the subject meets it again and shows the old motion even though the host's retarget failed.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/voice/stagger/delay.ts
- size: function
- cause: revival commits before asking the fallible stagger callback
- confidence: sure

## Retiring the last shared motion voice deletes runs unrelated to the earlier voice
- where: src/engine/voice/stagger/strays.ts:65 (unplay)
- scenario: On a mix without history, cue a tween twice with disjoint named subjects a and b and probe both. Retire a's voice, drop a, then retire b's voice. Dropping a removed its stray subject but left the empty reverse index for the motion. The final retirement releases every run, so an explicit-time tween.read(b, 50) returns undefined even though b had a run and only a was dropped. The same read remains available when b's voice plays alone.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/strays.ts, src/engine/voice/stagger/stray-subjects.ts, src/engine/voice/drop.ts
- size: function
- cause: an empty stray index triggers release of all motion runs
- confidence: sure

## An unprobed revival can keep its retired voice's journal registered forever
- where: src/engine/voice/stagger/staggers.ts:482 (prune)
- scenario: On a mix with bounded history, probe a subject of a finite unnamed staggered tween, fade the subject out, and let the fade finish while the voice still plays. Retarget the subject to revive it, then let the voice finish without probing that subject again. The revival creates a durable reservation. When the retired voice ages out, no meeting or subject drop has consumed it and pruning skips durable reservations. The mix's journal registry still holds the nonempty journal and its subject. Repeating the sequence with short-lived voices accumulates journals past the history window.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/voice/gone/release.ts
- size: function
- cause: durable reservations have no retirement expiry
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/stray-subjects.ts
src/engine/voice/stagger/strays.ts

<!-- done: 6 findings, files read: 6 -->
