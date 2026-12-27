## A listener registered on another mix during seek dispatch hears the same seek
- where: src/engine/history/tape/onseek.ts:41 (told)
- scenario: Register a transport onSeek listener that adds an onSeek listener to an existing member mix, then seek the transport. The member's listener list is read after the transport handler runs, so the new listener hears the seek already being dispatched. The listener should first run on the next seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: listener snapshots are taken per dispatch target
- confidence: sure

## A third stagger branch can take away an answer shared by the first two
- where: src/engine/history/tape/stagger-branches.ts:84 (forkBranch)
- scenario: Cue a stateful voice with an unnamed stagger, then meet a new subject at mix time 70 and make a taped call at 100 on branch A. Seek to 40, sync to 80 and make a different call to start B. The answer at 70 is shared by A and B and is left in the live journal. Seek back to 40 again and start C with a call at 60. The answer at 70 is now detached under B alone. Seek back to 40, select A directly from C, seek to 70 and probe the subject. Rejoining A cannot recover the shared answer, so the probe asks stagger again and can use a different delay.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared prefix owned by only the live branch
- confidence: sure

## Dropping a mix to start a branch files its old stagger answers under the wrong branch
- where: src/engine/history/tape/stagger-branches.ts:46 (detach)
- scenario: On a shared transport, cue an unnamed stagger on mix A. With a second mix keeping the transport active, make a taped call on the original branch at 100, then probe a fresh subject on A at 120. Seek back to 40, advance to 60 and start another branch by calling transport.drop(A). The drop removes A from members before record forks the journals, so the original branch's saved future omits A. Seek back to 40 to reattach A, switch to the original branch and seek past its call at 100. Branch selection takes the answer from A's live journal and files it under the drop branch. A probe at 120 asks for a new delay instead of using the original answer.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: journal fork sees membership after the drop
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 3 findings, files read: 3 -->
