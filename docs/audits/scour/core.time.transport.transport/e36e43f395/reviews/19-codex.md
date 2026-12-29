## A seek from a cancellation callback can leave another dropped booker's events scheduled

- where: src/engine/time/transport/transport.ts:758 (unbook)
- scenario: Give one mix two bookers with upcoming events, and have the first booker's cancel callback seek the shared transport forward past the drop. The nested seek leaves the mix off the transport. Its seek notification skips dropped mixes, while the original drop's cancellation loop stops when it sees the seek generation changed. The second booker's upcoming events remain scheduled after its mix has been removed and will receive no more syncs.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: a new seek invalidates drop cancellation even while the mix stays detached
- confidence: sure

## A sync inside a booker's take lets the older booking batch resume against a stale clock

- where: src/engine/time/transport/transport.ts:568 (validateSync)
- scenario: A booker with 100 ms lookahead and zero late tolerance sees announced marks at host times 150 and 160 during sync(100). Its take for 150 calls sync(200) on the transport, with the booker's outside clock also advanced to 200. The nested scan skips the now-late mark at 160, but the outer scan resumes with its original time and still takes it as an upcoming mark. The nested sync needs to be refused before moving the clock, or the obsolete batch must stop.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/book.ts
- size: function
- cause: sync can reenter a booking pass without invalidating the original scan
- confidence: sure

## A transport paused from its first frame retains expired tape entries indefinitely

- where: src/engine/time/transport/transport.ts:1165 (shedHistory)
- scenario: Use finite history with a tape and no store, set rate to zero before the first sync, then keep syncing and writing mix controls on successive frames while paused. Old numbered frames at that mix time age out by host time. The pruning lookup remains at now minus history.ms, before the first frame's mix time, so it never yields a stamp. The tape keeps growing with calls that precede every surviving seekable frame.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: tape pruning uses only the mix-time floor and ignores the oldest retained held frame
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 3 findings, files read: 1 -->
