## A cancellation callback can invalidate the first item in a booking batch
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: With a 100 ms lookahead, sync at host 0 with a voice's hit at 80 and a different voice's custom mark at 110. The hit is booked and the custom mark remains outside the window. Halve the first voice's rate at 0, then sync at 20. The marks scan collects the custom mark, then the hits scan cancels the booking for 80 because the hit moved to 160. Let the hit's cancel callback fade the second voice with `over: 0`. When the custom mark is first in the new batch, it is still handed over for 110 because revalidation starts only after a take. It should be skipped.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: revalidation tracks take callbacks but misses cancellation callbacks
- confidence: sure

## A nested sync can make the outer batch hand over a hit as on time after its deadline
- where: src/engine/time/transport/book.ts:207 (Book.sync)
- scenario: With an outside clock that follows the host, book hits at 50 and 60 with `ahead: 100` and `late: 50` on a sync at 0. In the take for the first hit, advance the outside clock to 100 and call `mix.sync(100)`. The inner scan cannot find the second hit because the outer scan has already advanced the track through 100. On return, the outer batch still uses its snapshot from time 0 and hands over the second hit with when 60 and lateBy 0. The hit should be handed over at outside time 100 with lateBy 40.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: nested sync advances the clocks while an outstanding batch holds stale snapshots
- confidence: sure

## A hit booked at its new time after a seek can be taken twice
- where: src/engine/time/transport/book.ts:206 (Book.sync)
- scenario: At host time 0, the take of a first hit seeks the second hit's voice from 0 to 20. The second hit is at voice time 80 and is still inside the lookahead, so stillDue moves it to host time 60 and it is taken. At the next sync, host 10, let the outside clock read 100, so the outside clock has played that booking. The hit scan still sees the old track jump count, treats the booking as predating the seek, removes it, and scans from voice time 20. It takes the same hit again even though the booking was already made after the seek at the correct new time.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: same-batch retiming does not reconcile the track's seek state
- confidence: sure

## Unlimited lateness loses announcements during a stalled frame
- where: src/engine/time/transport/book.ts:423 (Book.marks)
- scenario: Use the playground event log's `late: Number.POSITIVE_INFINITY` on a mix without history. With a 10 ms lookahead, announce a mark for 50, sync at 0, and stall until 100. Book.marks requests every past mark, but landAnnounced has already discarded the mark because it omits infinite-late bookers when computing retention. The first sync that could book the announcement skips it. The same booker can take a voice hit at 50 late from the retired-voice scan.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/announce.ts
- size: function
- cause: booking and announcement retention disagree on unlimited lateness
- confidence: sure

## Files read

src/engine/time/transport/book-items.ts
src/engine/time/transport/book.ts

<!-- done: 4 findings, files read: 2 -->
