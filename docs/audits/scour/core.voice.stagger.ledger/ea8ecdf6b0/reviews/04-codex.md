## Stagger journals retain evicted frames during a pause
- where: src/engine/voice/stagger/staggers.ts:550 (Staggers.prune)
- scenario: With a one-second history, sync at 0 and 100, pause at mix time 100, then continue syncing and meeting and dropping subjects on an unnamed staggered voice. Frames.push evicts frames inside the run at 100 while the frame at 0 stays at the front. The journal tests only the mix-time cutoff and the sequence of the first frame, so each answer and departure in the paused run remains in memory even after its frame is evicted. The journal should shed entries as the paused history window advances.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/ledger.ts, src/engine/time/transport/transport.ts
- size: function
- cause: journal pruning only sees the front of the frame window
- confidence: sure

## A failed forward seek can make a trace reservation permanent
- where: src/engine/voice/stagger/staggers.ts:457 (Staggers.save)
- scenario: On a history mix, seek back to a frame before two recorded calls. Use timing with an explicit unmet subject to leave a trace-only stagger reservation at that frame. Replay a call that reads the subject's velocity on its stateless voice, adopting the reservation, then let a later call throw. The seek restores the journal's map and entry state, but retainReservation already deleted trace from the shared entry. After the history window passes, a first probe still uses the old delay instead of asking again.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/delay.ts
- size: function
- cause: rollback shares reservation entries with an in-place flag mutation
- confidence: sure

## A projection on a paused frame skips stagger answers from before a later drop
- where: src/engine/voice/stagger/staggers.ts:256 (Staggers.next)
- scenario: Pause a mix with history and no tape, then save a frame number before a long-lived unnamed staggered voice meets A. At later host frames at the same mix time, probe A with delay 20, drop A, and probe A with delay 80. Seek back by frame number and read `mix.project(mix.now).probe(A)`. The copy has no record of A and reads the replay queue. Its time-only cutoff treats the later drop as already past and gives 80. A live probe from the saved frame gives 20.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts
- size: function
- cause: projected departures are matched by sampled time alone
- confidence: likely

## Shortening history leaves expired stagger reservations available until another frame
- where: src/engine/voice/stagger/delay.ts:52 (staggerKept)
- scenario: In a mix with one second of history, use timing with an explicit unmet subject at mix time 100 to keep a trace reservation. Sync to 600 and set historyMs to 100. Probe the subject before the next sync. The setter sheds history immediately, but the stagger journal is only swept on a frame or when written. The probe takes the expired reservation before the journal write gets a chance to prune it. The probe should ask for the current delay.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts, src/engine/voice/stagger/ledger.ts
- size: function
- cause: immediate history trimming omits the stagger journals
- confidence: sure

## Files read

src/engine/voice/stagger/asked.ts
src/engine/voice/stagger/delay.ts
src/engine/voice/stagger/ledger.ts
src/engine/voice/stagger/staggers.ts

<!-- done: 4 findings, files read: 4 -->
