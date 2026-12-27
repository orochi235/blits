## A listener added to a mix during seek notification hears that same seek
- where: src/engine/history/tape/onseek.ts:47 (told)
- scenario: A transport's onSeek listener registers a new onSeek listener on an existing mix. told snapshots the members before notifying the transport, but reads each member's listeners afterward. The new listener hears the seek already being announced. The same occurs when the first mix registers a listener on a later mix. Registrations made during dispatch should wait for the next notification.
- evidence: read
- severity: medium
- size: function
- cause: listeners snapshotted per recipient instead of per dispatch
- confidence: sure

## A branch cut between paused frames can reuse a stagger answer from the discarded future
- where: src/engine/history/tape/stagger-branches.ts:88 (forkBranch)
- scenario: At rate 0, keep two successive frames at the same mix time with no taped calls between them. First probe a subject on an existing stateful staggered voice in the second frame, then seek by frame number to the first. Make an unrelated taped cue to branch from a future that has a later recorded call, and probe the subject with a changed stagger callback result. The old meeting is ahead by frame number, but its tape stamp and mix time match the first frame, so fork treats it as shared. The new branch reuses an answer from a meeting it never reached.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design
- cause: branch cut has no frame coordinate
- confidence: sure

## A transport drop can lose the removed mix's stagger answers from the saved branch
- where: src/engine/history/tape/stagger-branches.ts:51 (detach)
- scenario: On a shared transport, probe a stateful staggered voice for the first time after a taped cue on a different mix. Seek back before both, then drop the staggered voice's entire mix with Transport.drop. The drop removes that mix from members before record forks the old future, so its journal is omitted. Seek back to reattach the mix, switch to the saved cue branch, seek forward and probe. Selecting the saved branch can take that answer out of the reattached journal into the drop branch, and there is no saved copy to restore. The callback is asked again on the original branch.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: journal capture happens after transport membership changes
- confidence: likely

## A failed forward seek can consume stagger answers on an unforked tape
- where: src/engine/history/tape/stagger-branches.ts:159 (guardBranches)
- scenario: First probe a subject on a stateful staggered voice at 60, drop it at 100, and make another taped call at 150. Seek back to 40 and forward past the drop, with a reduce callback that throws while beginning the 150 frame. Replaying the drop consumes the queued first-meeting answer and the queued leaving. The seek returns to 40, but guardBranches skipped saving the journal because no branch had ever been detached. A subsequent seek to 60 and probe asks stagger again in place of the original recorded answer.
- evidence: read
- severity: medium
- size: function
- cause: journal rollback is conditional on a prior branch
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 4 findings, files read: 3 -->
