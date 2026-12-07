## Reviving an unnamed motion subject without history can use two different staggers
- where: src/engine/voice/stagger/delay.ts:50 (delayAhead)
- scenario: Probe a subject of an unnamed motion voice, fade it out, then retarget it at voice time 100 while its stagger callback now returns 20 on the first call and 40 on the second. Revive uses 20 to stamp the change at 80, but without history the next probe asks again and reads at subject time 60. The retarget should be stamped using the same delay the revived subject reads with.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: the pending answer is stored only in the history journal
- confidence: sure

## A held revive delay can expire before the subject's first probe
- where: src/engine/voice/stagger/staggers.ts:184 (shed)
- scenario: With 100 ms of history, revive a faded subject with an untimed retarget and a stagger of 20, then leave it unprobed. Advance 101 ms and probe a different new subject of the same voice. The new entry expires the revived subject's still-unused delay. If its callback now gives 40, the first probe uses 40 even though the retarget was stamped using 20.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: unused live reservations expire like replay history
- confidence: sure

## Replay treats NaN stagger answers as subject departures
- where: src/engine/voice/stagger/staggers.ts:22 (isLeaving)
- scenario: An unnamed voice's stagger callback yields NaN for a subject with missing layout data. After filling that data in, seek back to before the meeting and replay it. The journal skips its saved NaN as a departure and asks again or consumes a different saved delay. It should replay the answer it recorded.
- evidence: read
- severity: low
- fix:
- size: function
- cause: NaN is both a callback result and a departure marker
- confidence: sure

## Expired stagger answers retain dropped objects until another journal write
- where: src/engine/voice/stagger/staggers.ts:176 (push)
- scenario: Probe and drop a large batch of object subjects of a long-lived staggered voice within one history window. Keep syncing and reading already-met subjects after the window passes. The journal still strongly references the dropped objects in its list because neither syncing nor existing-record reads run its pruning. The expired entries should release those references once history moves past them.
- evidence: read
- severity: medium
- fix: src/engine/mix/move.ts
- size: design
- cause: pruning runs only when appending an entry
- confidence: sure

## Dropping an unprobed revived subject leaves its reserved delay behind
- where: src/engine/voice/stagger/staggers.ts:101 (leave)
- scenario: Under history, probe a subject, fade it out, then retarget it to revive it and reserve a delay. Drop it before probing it again. The ahead queue only has the reserved answer and the last given entry is already a departure, so drop leaves the reservation intact. The next probe reuses that answer after the drop instead of asking for the subject's new delay.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a live reservation and a replay answer share the same queue state
- confidence: sure

## Read ahead misses a new stagger after dropping a long-lived subject
- where: src/engine/voice/stagger/staggers.ts:115 (leave)
- scenario: In a stateless staggered voice, meet A, let its first answer age out by meeting B, then drop and re-probe A within the history window. Seek to just before the drop and project past it. A's old subject record is restored by the seek, but the stagger journal never recorded the drop because the old answer had expired. The projection asks for the answer after the next departure, finds no departure marker, and falls back to A's old delay even though the new answer is in the replay queue.
- evidence: read
- severity: medium
- fix: src/engine/history/history.ts
- size: function
- cause: departure logging depends on a retained answer rather than the departing record
- confidence: sure

## Retired shared motion patches accumulate in the stray registry
- where: src/engine/voice/stagger/strays.ts:25 (unplay)
- scenario: Repeatedly cue two overlapping named voices on a fresh motion patch for the same long-lived string subject, then retire them in order. The first retirement adds the patch to the subject's stray list, and the second clears only the patch's playing count and broad stray flag. The subject keeps every retired patch alive and its eventual drop scans the whole list.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: per-subject stray entries have no final-patch cleanup
- confidence: sure

## A new tape branch can consume a discarded branch's stagger answers
- where: src/engine/voice/stagger/staggers.ts:103 (leave)
- scenario: Meet a subject, drop it at 100 ms, and meet it again with delay 20. Seek to before the drop, change the data the stagger callback reads so it would now give 40, and issue a new drop before 100 ms. The new drop consumes the old branch's queued departure, and the subsequent meeting takes its queued delay of 20 even though the new host call cut that future off the tape.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: ahead queues do not distinguish replayed calls from a new tape branch
- confidence: sure

## Seeking before a shared motion cue can strand its patch in the broad stray set
- where: src/engine/voice/stagger/strays.ts:31 (unplay)
- scenario: Cue two overlapping unnamed voices on one motion patch and retire one while the other plays. Seek to before both cues and make a new host call that cuts them off the tape. The seek rebuilds playing counts without those voices, but their patch remains strongly held in the broad stray set. No surviving voice can retire and remove it, and every subsequent subject drop still visits it.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: function
- cause: broad stray membership survives rewind independently of playing counts
- confidence: sure

## Files read
src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/staggers.ts
src/engine/voice/stagger/strays.ts

<!-- done: 9 findings, files read: 4 -->
