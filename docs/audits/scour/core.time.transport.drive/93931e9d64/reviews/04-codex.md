## A branch cut at a repeated host timestamp keeps a mix that joined on the discarded future
- where: src/engine/time/transport/joined.ts:40 (joinedHere)
- scenario: Sync a taped transport twice at timestamp 100, join a mix in the second frame, and cue it there. Seek to the first frame by number, then cue a voice on an existing mix to replace the future. The join and the replacement call have the same host time, and the tape prefix before the join is still present. Both strict host-time comparisons pass, so `has` says the future mix already joined and `dropReplaced` leaves it attached. The mix joined in the discarded second frame.
- evidence: read
- severity: medium
- fix:
- size: design
- cause: join records omit the frame
- confidence: sure

## A host-time start can miss the sync that hands a forward drive back to the live clock
- where: src/engine/time/transport/drive.ts:67 (driven)
- scenario: On a taped mix, set rate 0.5 to establish a pace, cue a voice for host timestamp 250, and sync through host timestamp 200. Run backward for a frame without crossing the cue call, then set rate 1 and sync at host timestamp 260 while the drive's destination is still behind the old mix-time high-water mark. The driven seek puts the voice back using recorded host time, and the moving drive fails the held-pin check. The handoff then advances host time across 250 without moving the pending voice. The voice waits for another sync even though this sync has reached its start.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: host-time handoff skips pending placement
- confidence: sure

## A cue made while the drive holds can start before its requested host timestamp
- where: src/engine/time/transport/drive.ts:44 (driven)
- scenario: Keep a recorded call ahead so a reverse drive stays held at the history floor. If the latest sync was at host 1000, the drive has counted through effective host 1000, and the restored historical host time is 200, the driven seek leaves offset 800. Cue a top-level voice with start 1100. The cue converts that to 300 using the seek offset, then compares it with the drive's host reading of 1000 and treats the start as already reached. The voice should still wait for host 1100.
- evidence: read
- severity: medium
- fix: src/engine/voice/cue.ts, src/engine/time/resolve.ts
- size: design
- cause: cue conversion and held placement use different host clocks
- confidence: sure

## A held pin can undo a newer seek made by an onSeek listener
- where: src/engine/time/transport/drive.ts:52 (driven)
- scenario: Cue a future host-time start, sync several frames while it is pending, then run backward. On a reverse sync after the pin's host timestamp, have a one-shot onSeek listener set rate 0 and seek farther back to a frame where the voice is still pending. A backward seek restores the pending state and reanchors the same drive object. The outer sync's drive identity check passes and its due-pin pass calls land with the outer seek's old destination, moving the mix away from the listener's newer destination. Placement should use the newer seek's frame and time.
- evidence: read
- severity: medium
- fix:
- size: function
- cause: stale destination after listener reentry
- confidence: sure

## Files read

src/engine/time/transport/drive-host.ts
src/engine/time/transport/drive.ts
src/engine/time/transport/joined.ts
src/engine/time/transport/stamps.ts

<!-- done: 4 findings, files read: 4 -->
