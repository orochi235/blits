## A failed rebasing sync changes historical clock reads
- where: src/engine/time/transport/transport.ts:526 (cutShort)
- scenario: Sync an unpaced mix at 0 and 100, cue a voice, and call rebase(). Have the mix's reduce callback throw once at the start of sync(1000), when the sync tries to land the cue. Before moving the mix, syncAt sets offset to 900. The recovery restores timestamp to 100 but leaves that offset in place, so time(50) returns -850 instead of 50 until another sync. A failed sync that never moved the clock should leave its previous host-to-mix mapping intact.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: incomplete clock rollback
- confidence: sure

## Clock queries run ahead during a partially replayed rebase gap
- where: src/engine/time/transport/transport.ts:1009 (time)
- scenario: Use the grouped rebase sequence in test/engine/history/tape/onseek.test.ts. After the rewind and sync(base + 150), the clock is at mix time 100 with 50 host ms of the gap left. Query time(base + 175) before syncing there. The pace predicts about 125, but sync(base + 175) spends those 25 ms on replayRebaseGap and stays at 100. when(125) likewise omits the remaining gap from its timestamp.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: clock queries omit the outstanding replay gap
- confidence: sure

## A paused transport with no mixes sleeps before its next recorded announcement
- where: src/engine/time/transport/transport.ts:392 (inert)
- scenario: Put a history-backed transport with no mixes on a ticker. Sync at 0, set rate to 0, sync at 20 and save that frame, then sync at 100 and announce a named score mark. Seek to the saved frame. The seek wakes the ticker, but if its first sync is 16 ms later, 64 host ms still remain before the announcement should replay. The empty transport reports inert and the ticker stops scheduling frames, so the mark never returns. The ticker should keep the deadline for the pending tape call, even while mix time is paused.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: empty transport ignores pending replay
- confidence: sure

## Rebasing during a partially replayed pause spends the recorded pause
- where: src/engine/time/transport/transport.ts:646 (syncAt)
- scenario: Replay the grouped rebase in test/engine/history/tape/onseek.test.ts through sync(base + 150), where mix time is 100 and about 50 host ms of the recorded gap remain. Call rebase() before suspending the host loop and resume with sync(base + 1150). That rebasing sync should discard the entire 1000 ms host gap. Instead it first uses the gap to clear replayRebaseGap, so sync(base + 1175) moves the mix about 25 ms when it should still be at 100.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: replay gap is charged before a host rebase discards elapsed time
- confidence: sure

## Files read

src/engine/time/transport/transport.ts

<!-- done: 4 findings, files read: 1 -->
