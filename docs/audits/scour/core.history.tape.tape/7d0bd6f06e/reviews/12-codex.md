## A seek listener added to a later mix can hear the dispatch that registered it
- where: src/engine/history/tape/onseek.ts:47 (told)
- scenario: On a transport with mixes A and B, register a transport onSeek listener that subscribes to B.onSeek during its first notification. B already belonged to the transport when the seek landed. The new B listener hears that same seek because B's listeners are copied after the transport listener returns. The Behavior decision on listener dispatch says a listener added during dispatch waits for the next event. An A listener subscribing to B has the same problem.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: listeners snapshotted per mix after dispatch starts
- confidence: sure

## An earlier third branch can take a shared stagger answer away from the first branch
- where: src/engine/history/tape/stagger-branches.ts:88 (forkBranch)
- scenario: Use the stateful stagger setup from test/engine/voice/stagger-seek.test.ts. After a common cue, first meet a subject at mix time 45 with delay 20 and make branch A's first host call at 100. Seek to 30, run to 60 without meeting the subject, and start branch B with an unrelated cue. A's detached future omits the answer at 45 because it is shared with B and stays in the journal. Seek to 30 again and start branch C at 40. The second fork takes the answer out of the journal and saves it only under B. Seek to 30, switch to A, seek to 100, then meet the subject afresh with the stagger callback now returning 80. A restores its detached entries and no longer has the answer at 45, so it asks again instead of giving 20.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared entries have no durable owner across forks at different times
- confidence: sure

## Descendant calls on two branches can overwrite each other's timing on tapes without idAt
- where: src/engine/history/tape/tape.ts:196 (record)
- scenario: Use the tape without idAt exercised in test/taperate.test.ts. On A, make calls at host times 100, 200 and 300 at rate 1. Seek to the fork before 100. On B, make a Mix.call at host time 100 that sets rate 2, then make calls at the same internal host times 200 and 300. Only the sibling stamp at 100 is made distinct. Both 300 entries are stored under the fallback key for predecessor 200 and timestamp 300, so B's later mix time replaces A's. Switch back to A and seek to a mix time just past A's last call but before B's last call. Replay treats A's last call as still ahead, using B's stamp metadata.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts
- size: design
- cause: adjacent timestamps identify siblings but can repeat across descendants
- confidence: sure

## A new branch reuses stagger answers from later paused frames
- where: src/engine/history/tape/stagger-branches.ts:88 (forkBranch)
- scenario: Pause a taped mix with a stateful staggered voice using rate 0. Save the frame number, sync to another host frame at the same mix time, and first probe a subject there with delay 20 before recording another host call. Seek to the saved frame by number, change the callback's delay to 40, and make a new branch with an unrelated cue before probing the subject. The seek moves the later answer ahead, but the fork leaves it in the live journal because both frames have the same mix time and preceding tape stamp. The new branch's first probe reuses 20 from a frame that lies after its branch point.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design
- cause: branch positions collapse distinct paused frames
- confidence: sure

## Replaying a Mix.call that joins a mix leaves duplicate transport members
- where: src/engine/history/tape/onseek.ts:126 (recordCall)
- scenario: On a taped transport, use an existing mix's Mix.call to construct and cue another mix with the same transport, using ordinary mix construction as in test/engine/time/transport/has.test.ts. Seek back before that call and forward through it twice. Seek back keeps the original mix in transport.members and hides its membership at earlier frames. Replay calls the constructor again, and noteJoin skips recording the join while replaying. The original mix counts as present again beyond the join, and the new ones have no historical join boundary, so members accumulate and the new mixes still count as present when seeking back before the call.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/joined.ts, src/engine/time/transport/transport.ts
- size: design
- cause: grouped replay recreates joins without restoring membership identity
- confidence: sure

## Dropping a mix to start a branch misfiles its stagger answers
- where: src/engine/history/tape/stagger-branches.ts:50 (detach)
- scenario: Give a member of a taped transport a stateful staggered voice. After a saved frame, make an unrelated taped call and first meet a subject with delay 20. Seek back to the saved frame and start a branch with transport.drop(member). Transport.drop removes the member before record forks its stagger journals, so the old branch is filed without that member's answer and the answer stays in its live journal. Seek back before that drop to reattach the member, switch to the original branch, and seek forward. Branch selection now finds the member and files the answer under the new drop branch, then restores the incomplete original branch. Probing the subject asks for a new delay instead of reusing 20.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: the branch forks after the dropped member leaves the traversal
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 6 findings, files read: 3 -->
