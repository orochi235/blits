## A booker misses hits from a voice that starts and ends between syncs
- where: src/engine/mix/move.ts:497 (prune), src/engine/mix/hosts.ts:49 (book)
- scenario: Sync at 0 with a booker using ahead: 50 and late: 150, then cue a 100 ms one-pass voice with a hit at 60 ms and sync at 110. The voice is only in the retired list when the booker first sees it. The retired scan requires an existing track, so the 50 ms late hit is lost.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: line
- cause: retired scan only looks up existing tracks
- confidence: sure

## Pruning discards late voice marks before the booker sees them
- where: src/engine/mix/move.ts:568 (leave)
- scenario: Without history, book with ahead: 20 and late: 100 and sync a 100 ms one-pass voice at 0 and 110 with a zero fade. Its end at 100 was outside the first lookahead, then leave removes the voice and drops its mark-index entry before the second booking pass. The end mark should be taken 10 ms late.
- evidence: read
- severity: medium
- fix: src/engine/mix/hosts.ts, src/engine/time/transport/book.ts, src/engine/marks/listed.ts
- size: design
- cause: retired voices are excluded from mark booking
- confidence: sure

## An unlimited late window still drops overdue announced marks
- where: src/engine/mix/move.ts:71 (moveTo)
- scenario: Use late: Number.POSITIVE_INFINITY as in test/engine/time/owner.test.ts, sync at 0 without history, announce a mark at host time 50, then sync at 100. The prune cutoff ignores the unlimited window and drops the mark before the booker can take it 50 ms late.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: design
- cause: the announcement cutoff ignores infinite lateness
- confidence: sure

## Normalizing a reversing clock drops a just-crossed hit
- where: src/engine/mix/move.ts:474 (turn)
- scenario: At time 0 ramp a live one-pass voice from rate 1 to -1 over 200 ms. Give it a hit at voice time 49 ms, use a 20 ms lookahead and 100 ms late window, and let the next sync stall until 120. The clock crossed 49 on its way to the peak of 50, then fell to 48. By booking time the ramp starts at rate 0, so the scan no longer sees the peak and misses the late hit.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book-items.ts, src/engine/time/transport/book.ts
- size: function
- cause: hit scanning only sees the normalized clock
- confidence: sure

## An anchor on a pre-sync announcement waits an extra frame
- where: src/engine/mix/move.ts:63 (moveTo)
- scenario: On a fresh mix, announce 'go' without an explicit timestamp and cue a voice with anchor: { start: { with: 'go' } }. On the first sync, placement sees the announcement's unresolved timestamp and leaves the voice pending. The same move then gives the announcement its timestamp, but the single mix never places the anchor again in that frame.
- evidence: read
- severity: medium
- size: function
- cause: announcement timestamps are assigned after anchor placement
- confidence: sure

## Files read

src/engine/mix/hosts.ts
src/engine/mix/move.ts
src/engine/mix/plot.ts

<!-- done: 5 findings, files read: 3 -->
