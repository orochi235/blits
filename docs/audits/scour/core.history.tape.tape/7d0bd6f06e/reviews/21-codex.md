## Recording a new branch overwrites the wake time a saved branch needs
- where: src/engine/history/tape/tape.ts:148 (record)
- scenario: Read a mix as inert, start a fade on it while it sleeps, then sync to wake it and record a later call. Seek to between the fade and its wake, then record an unrelated call to make a new branch. The pending fade must be free to wake on the new branch's next sync, but cutting its wake also changes the Woke object the original tape operation closes over. Seek back past the fade and replay the original future and that operation uses the cut wake time in place of the original sync's wake time.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/doze.ts
- size: design
- cause: wake marker shared between a live restored ramp and a saved tape operation
- confidence: sure

## A later driver call loses the recorded sleep of a mix recreated by an earlier call
- where: src/engine/history/tape/tape.ts:255 (inSleep)
- scenario: On a shared transport, make a child mix in a driver's first Mix.call and keep that run's child in a variable. Sync, read the child as inert, and use a second Mix.call on the persistent driver mix to cue on the child. Sync to wake it. Seek back before the first call, then forward through both. The second callback correctly cues on the latest child, but its sleep wrapper looks up the original child, which the live stage skips. The cue starts at the second call's frame instead of the recorded wake frame.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: sleep wrapper uses the original mix identity while the driver callback uses the replacement
- confidence: sure

## A paged voice loses the stagger answers detached for its saved branch
- where: src/engine/history/tape/stagger-branches.ts:91 (rejoin)
- scenario: Configure a history store and give a storeable voice cued with as an unnamed stagger whose delay comes from a driver setting. Meet a subject on one future, seek back, then record a different future so the first one's answer is detached. Let the voice finish and page out. Prepare and seek back to the fork, select the original branch, and meet the subject after changing the driver's setting. The restore adds the old journal back to the mix's journal set, but the restored voice has a newly unpacked journal and cannot read the detached answer. The branch asks again and uses the new delay.
- evidence: read
- severity: medium
- fix: src/engine/voice/gone/revive.ts
- size: design
- cause: detached answers identify a journal by its in-memory object across paging
- confidence: likely

## A recreated mix loses the original read phase of a later driver call
- where: src/engine/history/tape/tape.ts:171 (record, TapeOp.apply)
- scenario: Create a child mix in one Mix.call and keep the child from the latest run. In a later frame, probe the child before a second Mix.call cues on it. Seek back before the creation, then replay both calls without a host probe between them. The second operation initializes looked on the old child, while the callback cues on the replacement with looked still false. A historical projection of the replayed frame can show the late cue in that frame's read, although the original frame's read did not contain it.
- evidence: read
- severity: medium
- fix: 
- size: function
- cause: grouped read-phase bookkeeping uses original mix objects across replay
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 4 findings, files read: 3 -->
