## A second hold counts time from the first hold's synthetic clock
- where: src/engine/mix/debug/hold.ts:54 (hold)
- scenario: Sync at host timestamp 100, hold at rate 0, receive another host sync at 200, and free the hold. Take a second hold before the next host sync, set its rate to 1, and sync at 216. The second hold initializes its host baseline from the transport's held timestamp of 100, so it advances 116 ms instead of the 16 ms host frame gap.
- evidence: read
- severity: medium
- fix: src/engine/mix/debug/tap.ts
- size: design
- cause: synthetic timestamp used as host baseline
- confidence: sure

## Subjects read by a booker's take callback expire one frame early
- where: src/engine/mix/debug/tap.ts:62 (fit)
- scenario: Watch a mix and have a booker's take callback probe a subject that no voice names explicitly. Transport.syncChecked has already advanced to the new frame when it calls the booker, but recordFrame still stamps the subject with the previous watch frame counter. When the following host sync starts and does not read the subject again, subjects() drops it even though it was read in the immediately preceding frame.
- evidence: read
- severity: medium
- size: function
- cause: frame age advanced after in-frame callbacks
- confidence: sure

## A booking canceled by a held seek can change the host rate immediately
- where: src/engine/mix/debug/hold.ts:75 (defer)
- scenario: Book a future event whose cancellation callback sets the mix rate to 0, take a hold, then seek while the booking is still ahead. seekTo calls the booker's sought method, which cancels the booking synchronously inside the hold's quiet scope. The rate write bypasses the queue and changes the underlying rate before free, although host rate writes during a hold are supposed to wait.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/time/transport/book.ts
- size: design
- cause: hold bypass remains enabled during host callbacks
- confidence: sure

## A partial first sync erases early reads from a mix that has yet to sample
- where: src/engine/mix/debug/early-reads.ts:32 (forgetEarly)
- scenario: Join A then B to a shared transport and probe a subject through B before the first sync. Give B a reduce callback that throws on that sync. Moving A clears the early-read records for all members, then B's reduce callback aborts its move before it can sample. Once the failed sync returns, B's watched entry no longer knows the subject, although B has still never sampled and has no subject chain to answer from.
- evidence: read
- severity: low
- fix: src/engine/mix/move.ts
- size: function
- cause: transport-wide clearing before all members sample
- confidence: sure

## Files read

src/engine/mix/debug/early-reads.ts
src/engine/mix/debug/hold.ts
src/engine/mix/debug/tap.ts
src/engine/mix/debug/watch.ts

<!-- done: 4 findings, files read: 4 -->
