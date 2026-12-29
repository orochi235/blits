## Pausing after a frame seek can strand recorded calls at the current mix time
- where: src/engine/time/transport/drive.ts:54 (driven)
- scenario: Sync twice at host timestamp 100 with the default rate, cue a voice in the second frame, and seek to the first frame by number. Set rate to 0 and keep syncing. The cue is ahead on tape at mix time 100, but the drive only tries to replay when its mix time changes. The zero-rate drive never moves or exits, so the cue remains pending on the tape even though its recorded host time has been reached. This is the repeated-timestamp replay sequence in test/engine/time/transport/transport.test.ts with a pause before syncing.
- evidence: read
- severity: medium
- fix: src/engine/time/transport/transport.ts
- size: function
- cause: held replay depends on the restored pace already being paused
- confidence: sure

## A mix appears to have joined before its creation when frames share a host timestamp
- where: src/engine/time/transport/joined.ts:36 (joinedHere)
- scenario: With a taped shared transport and an initial member, sync at 100, save that frame, sync again at 100 without recording calls, and construct a second mix on the transport. Seek to the saved frame by number. Both frames have host time 100 and the same tape cursor, so transport.has(secondMix) is true before the mix joined. If a call recorded after the join is ahead, writing a new call from the earlier frame also leaves the second mix attached to the replacement future.
- evidence: read
- severity: medium
- fix: src/engine/history/seek/seek.ts
- size: design
- cause: join identity omits the frame when host time and tape position tie
- confidence: sure

## A discarded future can leave stamp metadata growing on a tape without eviction notices
- where: src/engine/time/transport/stamps.ts:168 (Stamps.prune)
- scenario: Use the bounded tape with no retained alternate branches from test/taperate.test.ts, wrapped as a legacy TapeMaker that omits the optional onEvict hook. Record a root, then repeatedly seek to the fork and replace the future, using a cue after the fork at a host time later than a new call at the fork. Each iteration discards the previous future while the root and time-pruning boundary stay put. The discarded future has a stamp above the fork and stays in the strong map, so repeated branch edits can grow metadata beyond the tape's entry limit.
- evidence: read
- severity: medium
- fix: src/engine/history/tape/tape.ts
- size: design
- cause: legacy cleanup only observes changes at the tape floor
- confidence: likely

## A future host-time cue can start immediately on a paused reverse drive
- where: src/engine/time/transport/drive-host.ts:8 (heldHost)
- scenario: Sync at 0, set rate to 2, record a cue at host time 100, and sync at 150. Set rate to -1 and sync at 300, which seeks to mix time 150 and restores host coordinate 75. Pause the drive and cue another voice with start: 350. Cue placement subtracts the seek's offset of 225 and compares 125 with heldHost's 300, so the voice starts on cue instead of waiting another 50 ms. The timestamp conversion and the hold test use different host origins.
- evidence: read
- severity: medium
- fix: src/engine/time/resolve.ts, src/engine/voice/cue.ts
- size: design
- cause: new pins use the seek offset while held drives read continuous host time
- confidence: sure

## A reverse sync can overwrite a seek made by its onSeek listener
- where: src/engine/time/transport/drive.ts:48 (driven)
- scenario: Run a taped mix at rate 2 from host 0, cue a voice pinned to host 250, and sync at host 50, 100 and 150. Reverse at rate -1 and sync at host 300, seeking to mix time 150. In a one-shot onSeek listener, set rate to 0 and seek to the saved frame at mix time 100. The backward seek restores the pending pin and reanchors the same drive object. The outer sync still sees that object and a reached deadline, so it calls land at its obsolete target of 150 and moves the mix away from the listener's seek.
- evidence: read
- severity: medium
- fix:
- size: line
- cause: stale target survives a reentrant seek on the same drive
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts

<!-- done: 5 findings, files read: 4 -->
