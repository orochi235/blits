## A nested timing read can reserve a delay that the outer read overwrites
- where: src/engine/voice/stagger/delay.ts:115 (delayAhead)
- scenario: Ask for timing of an unprobed subject on an unnamed staggered voice. Its stagger callback, guarded against recursion, asks for timing of the same subject and returns 20 after the nested call. The inner callback returns 150, which the nested timing read reports and reserves. The outer read checks only for a standing subject record and overwrites the reservation with 20. The next probe uses 20 even though the nested read already reserved 150 for that meeting.
- evidence: read
- severity: medium
- size: function
- cause: callback recheck looks for a meeting but overlooks a reservation
- confidence: sure

## A failed forward seek can turn a trace-only reservation into a durable one
- where: src/engine/voice/stagger/staggers.ts:455 (Staggers.save)
- scenario: Trace an unprobed subject on a history-enabled motion voice. During a later forward seek, a replayed call reads that subject's velocity before it meets the voice, adopting the trace delay, and then throws. The seek restores the saved reservation map, but its entries are shared with the live map and the adoption deleted the entry's trace flag. After the history window passes, a probe still takes the failed seek's adopted delay instead of asking again.
- evidence: read
- severity: medium
- size: function
- cause: rollback snapshots reservation references without saving their mutable flags
- confidence: sure

## A projection of the current paused frame can use the delay from a later stay
- where: src/engine/voice/stagger/staggers.ts:259 (Staggers.next)
- scenario: Pause a history-enabled mix with an active unnamed voice and save the first paused frame number. In subsequent paused frames, meet a subject with delay 20, then drop it and meet it with delay 80. Seek to the saved frame so both answers and the departure are queued and the subject has no live record. Immediately call `m.project(m.now).probe(subject)`. This projection copies the current frame without replaying the drop, but the journal skips the first answer because the later departure shares its mix time. The projection uses 80 while a live probe at the same point uses 20.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: design
- cause: read-ahead departure cutoff ignores the projected frame
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts

<!-- done: 3 findings, files read: 4 -->

