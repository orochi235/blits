## A mark or hit first taken exactly on time cannot be canceled at that outside-clock instant
- where: src/engine/time/transport/book.ts:166 (Book.sync)
- scenario: With zero lookahead, sync on the host timestamp of an announced mark while the outside clock matches the host. The take schedules a cancellable event for the outside clock's current reading. Cancel the booker before the outside clock advances, as can happen within one audio render quantum. The booking starts with played set because at equals c, so cancel skips it. The outside clock is still exactly at the booking time, which the recorded behavior treats as about to play and still cancellable.
- evidence: read
- severity: medium
- size: line
- cause: inclusive played check when creating a booking
- confidence: sure

## A ticker can miss a remaining mix's last draw when an earlier mix is removed
- where: src/engine/time/transport/ticker.ts:190 (ticker.frame)
- scenario: Register an inert mix B after mix A and let the ticker cache B's due time as Infinity while both sleep. Wake A and B together. A now needs every frame and B has one upcoming boundary. Each frame while A is present breaks before refreshing B's cached due time. Remove A between frames and let the next frame reach B's boundary, where B becomes inert again. That frame syncs B but sees the stale Infinity and skips after, then sleeps with B's final change never drawn.
- evidence: read
- severity: medium
- size: function
- cause: the scheduling shortcut also skips refreshing draw boundaries
- confidence: sure

## An already played voice mark can be taken again after a slowdown
- where: src/engine/time/transport/book.ts:356 (Book.marks)
- scenario: Book a voice's end mark for host time 100 with 150 ms of lookahead. At host time 16 the outside clock jumps ahead of the booking, then slow the voice enough that its end moves past 300. Sync at host time 120. The moved mark is outside the listing window, and the old timestamp of 100 causes the played record to be deleted. When the moved end comes into range again it is taken a second time without any seek.
- evidence: read
- severity: medium
- size: design
- cause: old host timestamp used to decide played-mark retention
- confidence: sure

## Played marks that disappear before their predicted host time accumulate
- where: src/engine/time/transport/book.ts:357 (Book.marks)
- scenario: Book a voice's future end mark, let the outside clock pass its scheduled time while host time is still before it, then drop the voice before the host reaches that prediction. On the next sync the absent mark's played record gets time Infinity. Once the voice is gone and the mark will never be listed again, each subsequent sync keeps the record because Infinity is always greater than now. Repeat with new voices under one persistent booker to grow its mark map without bound.
- evidence: read
- severity: medium
- size: design
- cause: played marks retain no voice-lifetime check
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts
src/engine/time/transport/ticker.ts

<!-- done: 4 findings, files read: 3 -->
