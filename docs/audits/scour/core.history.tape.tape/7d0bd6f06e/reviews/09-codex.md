## Projecting a saved branch uses the outgoing branch's stagger answers
- where: src/engine/history/tape/tape.ts:397 (replay)
- scenario: Use the saved stagger branch sequence in test/engine/voice/stagger-seek.test.ts, where a subject was dropped and met again with delay 20. Seek back, fork with the new cue, seek back again, and select the saved drop branch. Project past the drop before seeking there. Replay on the copies skips the journal exchange, so the copy's stagger lookup has no access to the saved delay 20. A live seek over the same drop restores it. The projected subject should start with the saved delay as well.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/copy.ts, src/engine/voice/stagger/staggers.ts
- size: design
- cause: branch stagger selection is limited to live replay
- confidence: sure

## Branching immediately after selecting a saved future keeps stagger answers from the wrong future
- where: src/engine/history/tape/tape.ts:146 (forkStaggers)
- scenario: From a shared past, save a first future where a drop and fresh probe picked delay 20, then play a second future where they picked 40. Seek back and select the first future without replaying it. Make a fresh drop and probe with the stagger now returning 60. The first future already has a detached journal, so the fork skips detaching any answers. The second future's delay 40 is still attached and can be consumed by the new future instead of asking for 60.
- evidence: read
- severity: medium
- fix: src/engine/voice/stagger/staggers.ts
- size: design

- cause: tape branch selection and live journal ownership can diverge
- confidence: likely

## A replayed frame moves idle mixes whose sampling grid held them in place live
- where: src/engine/history/tape/tape.ts:336 (begin)
- scenario: Put two mixes on a transport, one idle with a 100 ms grid and a reduce callback. Sync at 100 and 150 with nothing waiting on that mix, then record a driver call on the other mix at 150. Live sync skips the gridded mix's move because it still samples at 100. Seek back and sync through the taped call. Replay calls move on the gridded mix and evaluates its reduce callback in the held cell. If the callback throws on that extra read, replay stops before applying the other mix's driver call, although the original frame had no such read.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: replay skips the per-mix sampling-grid movement check
- confidence: sure

## A failed seek can exchange stagger journals without advancing the tape
- where: src/engine/history/tape/tape.ts:397 (replay)
- scenario: Select a saved drop branch with a retained stagger answer, then seek forward across its first call while a reduce callback on the transport throws during the frame move. Replay exchanges the journals before beginning the frame. The seek rolls back the cursor and frames, but the journals stay exchanged. Select the previously outgoing branch again and project across its drop. The projection can now see the failed branch's answers even though the seek never applied its first entry.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts, src/engine/voice/stagger/staggers.ts
- size: design
- cause: the journal exchange happens outside seek rollback
- confidence: likely

## Files read

src/engine/history/tape/onseek.ts
src/engine/history/tape/tape.ts

<!-- done: 4 findings, files read: 2 -->
