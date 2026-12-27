## A listener added to another mix can hear a seek already being dispatched
- where: src/engine/history/tape/onseek.ts:41 (told)
- scenario: Two mixes share a transport. During its onSeek callback, the first mix subscribes a listener on the second. told snapshots members up front but copies each listener list only when reaching it, so the new listener hears the current seek. The listener registration decision in docs/decisions.md says it should first hear the next seek.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: listener snapshots taken separately during dispatch
- confidence: sure

## A third branch can strand an answer shared by two older branches
- where: src/engine/history/tape/stagger-branches.ts:84 (forkBranch)
- scenario: With a stateful voice, first meet a subject at time 70, then record a call at 100. Seek to 40 and branch with a call at 80. The answer at 70 stays in the live journal because both branches share it. Seek to 40 again and branch at 50 while the 80 branch owns the journal. The answer at 70 moves into the 80 branch's detached future alone. Seek to 40, switch to the 100 branch and play it again. Its detached future lacks that answer and the live journal no longer has it, so meeting the subject at 70 asks stagger again and can give a different result.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: shared answers filed under only the current journal owner at a later fork
- confidence: sure

## A failed forward seek can consume stagger answers on an unbranched tape
- where: src/engine/history/tape/stagger-branches.ts:158 (guardBranches)
- scenario: With a stateful staggered voice, first meet a subject at 70, drop it at 100, and seek back to 40. Attempt a forward seek past the drop without probing the subject on the way, and have a reduce callback throw in a later frame. Replaying the drop consumes the queued meeting and leave. Rolling back can put the replayed leave back ahead, but it cannot restore the spent meeting answer. A subsequent seek to 70 and probe can ask for a new delay even though the failed seek should have put the original answer back.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: journal rollback skipped on transports that have never forked
- confidence: sure

## Later calls on different branches can overwrite each other's stamps on a tape without idAt
- where: src/engine/history/tape/tape.ts:196 (record)
- scenario: Use a tape adapter that omits the optional idAt. Record one branch with calls at internal host times 60, 100 and 110 at rate 1. Seek to 40, start a new branch at host time 50 with a Mix.call that sets the rate to 2, and record calls at internal host times 100 and 110 again. The last calls share the fallback key (100, 110) despite having different mix times. Seek back to 40, switch to the first branch and seek to mix time 110. Replay looks up the second branch's later mix time for the first branch's final call and skips a call that is due.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/stamps.ts
- size: design
- cause: fallback stamp identity uses only two adjacent timestamps
- confidence: sure

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/stagger-branches.ts
src/engine/history/tape/tape.ts

<!-- done: 4 findings, files read: 3 -->
